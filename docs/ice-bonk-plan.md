# Ice Bonk (Game #15): Master Design, Performance & Multi-Agent Plan

A joyful, 60 FPS **3D arcade ice hockey** mini-game for **KiddoPlay**, inspired by Mountain Sheep's *Ice Rage* (see primary research in [docs/ice-rage-research.md](./ice-rage-research.md)) and reimagined as a sturdy, sunlit **kids-friendly 3D toybox** built with **Three.js**, **pre-baked offline PNG texture assets**, and **100% procedural Web Audio**.

Playable **solo (1P)** from a lively **Stand Fans POV** or **head-to-head on one device (2P)** from an overhead **Top-Down POV** across iPad, iPhone, and Desktop, completely offline via KiddoPlay's PWA cache.

---

## 1. Anti-Slop Direction (`DURING` Mode) & Visual Identity

> **Design Read**: Reading this as a playful 3D arcade sports toy inside KiddoPlay for ages 3 to 5 playing solo or with parents/siblings, in a warm hand-made Arena Scoreboard & Toybox Rink visual language, dial **ENERGY 3 / RHYTHM 2 / MOTION 3** on the live 3D rink and goal celebrations, paired with **ENERGY 2 / RHYTHM 2 / MOTION 1** on menus, character pickers, and modals so controls stay calm, large, and immediately readable.

### Core Anti-Slop Rules Enforced From Line 1
1. **Identity Motif (R-20, R-30)**: **Wooden Arena Scoreboard & Hockey Rink Boards**. Every panel, mode card, and scoreboard frame uses sturdy rounded rink-board framing (`14px` cards, `10px` small controls, `20px` modals), a crisp `2px` border, tactile `0 3px 0` pressable bottom edge, subtle rink red/blue accent stripes, and round brass/enamel LED goal indicator lamps. Distinct from `tiny-turbo` (checkered paddock), `brick-blitz` (chamfered vault), and `tank-royale` (riveted tin toy).
2. **Zero Emoji Slop (R-04, `DESIGN.md`)**: Zero Unicode emojis or icon-library lookalikes anywhere in Hub card art, menus, arena cards, power-up badges, or HUD buttons. Every icon lives in `src/games/ice-bonk/icons.ts` (`viewBox="0 0 32 32"` for controls, `0 0 48 48` for emblems, filled silhouette + darker outline + max 1 highlight, passing the 3-year-old silhouette test).
3. **Verified Light & Dark Palette (R-01, R-21, R-25, R-29)**:
   Every pair below was verified with `antislop-human/contrast-check.py` (Ink & Muted >= 4.5:1 on Page & Surface; Line, Primary & Focus `#2B8BC6` >= 3.0:1; On-Primary & On-Accent >= 4.5:1):

| Mode | Page | Surface | Ink | Muted | Line | Primary / On | Accent / On |
|---|---|---|---|---|---|---|---|
| **Light** (default) | `#EAF4FA` | `#FFFFFF` | `#15293E` (13.3:1) | `#46617B` (5.8:1) | `#5B7A96` (4.0:1) | `#0D6499` / `#FFFFFF` (6.4:1) | `#D63A32` / `#FFFFFF` (4.7:1) |
| **Dark** (bedtime) | `#15202E` | `#203145` | `#EFF6FC` (15.1:1) | `#B5C9DC` (9.7:1) | `#7392B0` (4.1:1) | `#6AC4F5` / `#0C2233` (8.4:1) | `#FF8C7A` / `#330D09` (7.7:1) |

   - **Color Purpose (R-31)**: `#0D6499` hockey rink blue grounds navigation and Team Blue; `#D63A32` goal-lamp red is reserved as the single focal accent (Play CTA, Team Red, Goal Horn alert); `#EAF4FA` frost-tinted canvas keeps the toybox sunny without sterile flat white.
4. **Typography (R-06, `DESIGN.md`)**: Self-hosted `Fredoka` (`--kp-font-kids`, weights 500/600/700). Short non-reader-friendly labels (icon-only or 1 to 2 words on HUD; 1 to 3 words on titles; zero text tutorials, replaced by animated ghost-stick/arrow visual cues).
5. **Dose Caps & Accessibility (R-03, R-10, R-13, R-19, R-32, R-39)**:
   - Zero stacked glassmorphism across HUD; opaque crisp scoreboard surfaces with maximum 1 translucent backdrop scrim on modals.
   - Zero neon glow spam; only 1 luminous focus effect per live playfield (the active **Rainbow Star Fire** puck streak or active **Power-Up** pickup beacon).
   - Touch targets >= `52px` on all toddler/play controls (`>= 44px` on secondary buttons) with clear gaps.
   - Full keyboard navigation (`Tab`, `Enter`/`Space`, `Escape` closing modals and returning focus, visible `#2B8BC6` focus ring).
   - `prefers-reduced-motion: reduce` stops idle crowd bobbing, snowfall drift, and menu transitions while preserving gameplay clarity.
6. **Hub Card Art & Visual Assets Concept (R-23)**:
   - **Hub Card SVG (`renderIceBonkCardArtSvg`)**: Bright sunlit rink corner framed by curved wood-and-cream hockey boards, two chunky toy characters (Pip in red helmet & Koko Bear in blue scarf) leaping toward a glossy black-and-star puck with playful curved skate trails and a classic red goal net with checkered mesh. Zero emojis.
   - **New `DESIGN.md` Row**: Add `ice-bonk` (`ib-` prefix, Energy 2 / Rhythm 2 / Motion 2 on chrome, 3 / 2 / 3 in live 3D arena) to `DESIGN.md` upon implementation.

---

## 2. Core Gameplay Loop, Modes & Kids-Friendly Rules

### Match Structure (Inspired by *Ice Rage*, Refined for All Ages)
- **Format**: `1 Skater + 1 AI Goalie` per team on a compact, single-screen rounded-corner rink (`20m x 12m` logical world units).
- **Zero Stoppages**: No whistles, offsides, or penalties. After a goal, a punchy `1.8s` celebration zoom + goal horn + crowd wave plays, followed by an instant center-ice puck drop (`3-2-1` visual ring pulse).
- **Match Duration**: Default **`1:30`** (configurable in setup: **`1:00`**, **`1:30`**, **`2:00`**).
- **Sudden Death Overtime**: If tied at `0:00`, the scoreboard flashes **"NEXT GOAL WINS!"** (plus golden star emblem) with zero pause; the next goal ends the match immediately.

### Three Play Modes
1. **1P Quick Match**: Pick **Arena**, **Ambience**, **Match Rule** (*Classic Goals* or *Bonk Battle*), **Duration**, **Power-Ups (ON/OFF)**, **AI Difficulty** (*Easy / Normal / Pro*), plus your **Skater & Goalie** vs CPU. Uses **Stand Fans POV**.
2. **1P Cup Tournament (5-Round Forgiving Ladder)**:
   - 5 consecutive rounds traveling across all 5 Arenas in order:
     1. *Toybox Stadium* vs Pip/Bibi (Easy)
     2. *Pinewood Pond* vs Koko Bear (Easy+)
     3. *Candy Carnival* vs Mimi Cat (Normal)
     4. *Polar Igloo Bay* vs Pogo Penguin (Normal+)
     5. *Starlight Space Dome* vs **Boss Rexy Dino & Bobo Panda** (Pro-friendly Boss)
   - **Forgiving Progression (Kids-Friendly Fix)**: Losing a round lets you **Retry that exact round** immediately (never wipes you back to Round 1 like *Ice Rage*'s zero-loss gate). Clearing each round awards **1 to 3 Stars** (`15` Cup Stars + `5` Arena Mastery Stars + `4` Milestone Stars = **`24` Total Stars** on the Hub card) and progressively unlocks Skaters, Goalies, and Stick Trails!
3. **2P Face-Off (Single-Device Local Multiplayer)**:
   - Play **Classic Goals** or **Bonk Battle** on the same iPad, iPhone, or Desktop keyboard.
   - Uses **Top-Down Overhead POV** with automatic Landscape/Portrait ergonomic adaptation.

### Kids-Friendly "Comic Boing" & Bonk Battle Mode
- **Classic Goals Mode**: Bumping an opponent without the puck triggers a comical **Boing!** lunge: the bumped skater bounces back with a squishy scale squash-and-stretch, drops the puck, spawns snow puffs + orbiting **3 golden dizzy stars** above their head for `0.95s` (invulnerable right after recovery so zero stunlocking!). Zero blood, zero grimace, pure *Tom & Jerry* toy slapstick.
- **Bonk Battle Mode** (kids-friendly *Rage-Off*):
  - Each skater has a **5-Shield Star Bar** mounted cleanly along the rink edge.
  - A clean body-bonk removes **1 Shield**; scoring a goal removes **2 Shields** and sends a playful confetti shockwave!
  - Dropping to `0` Shields triggers a funny `2.5s` **Dizzy Sit-Down** (stars spinning + confetti burst) while the opponent gets a free shot window, and awards **1 Match Star Point** (first to 3 Match Stars or highest score at time-up wins).

### Physics Feel, Goalie AI & Fun Modifiers
- **Responsive Ice Skating**: Authentic glide inertia + subtle curving **ice scratch decals** behind skates, tuned with **snappier turn-assist** so kids never feel stuck spinning in circles like a heavy truck.
- **Context-Sensitive Single Action Button (Exact *Ice Rage* DNA)**:
  - **With Puck (Tap)**: Snappy wrist shot along facing/aim vector.
  - **With Puck (Hold up to `0.75s`)**: Charges a **Power Slapshot**. A crisp 3D **aiming arrow** extends forward on the ice (color shifts blue -> gold -> crimson at max charge) while skater movement speed smoothly drops to `48%`, creating the classic risk/reward check window. Subtle **gentle goal-cone assist** on Easy/Kids Assist keeps shots rewarding.
  - **Without Puck (Tap/Hold)**: **Dash Boing!** lunge forward with `0.55s` cooldown to steal the puck and bonk rivals.
- **Air-Hockey Ricochets with Own-Goal Protection**: Pucks bounce briskly off rounded corner boards and goalposts, and goalies deflect live rebounds. Near a player's own goal crease, wall rebounds slightly damp inward velocity toward the player's own net so beginners suffer far fewer frustrating accidental own-goals.
- **Smart AI Goalies (All Difficulties)**: Goalies always track the puck intelligently along the crease arc with character-specific width and reflex timings. No Hard-mode "foosball stick hijack".
- **2-Goal "Rainbow Star Fire" Streak**: Scoring **2 goals in a row** ignites the skater and puck with a **Rainbow Star Fire** trail, +15% shot speed, arena horn cheer, and excited crowd wave until the opponent scores or steals momentum.
- **4 Fun Power-Ups (Toggleable ON/OFF, default ON in Quick Match/2P, optional in Cup)**:
  Spawns at center ice every `~16s` as a spinning 3D toy capsule with unmistakable silhouette:
  1. **Rocket Puck**: Next shot rockets with fiery rainbow tail & knockback deflect.
  2. **Jumbo Puck**: Puck grows `1.75x` for `7s` (hilarious giant bounces, harder for goalie to block).
  3. **Ice Cream Freeze**: Turns opponent's goalie into a smiling popsicle statue for `4s`!
  4. **Turbo Skates**: `+35%` skater speed + rainbow ice trail for `5s`.

---

## 3. Dual 3D Camera System & Ergonomic Controls

### 1P Camera: Broadcast "Stand Fans POV"
- **Placement**: Seated in the upper side grandstand looking down across the rink at `~38 deg` pitch (`FOV 40 deg`), framing the rink horizontally (Player 1 Blue on Left attacking Right; CPU Red on Right attacking Left).
- **Stadium Presence**: Because of the angled perspective, the player sees the **far grandstand crowd cheering**, the **3D mounted LED scoreboard** on the far boards, player benches, stadium trusses/pine trees/igloos/carnival tents/planets rising behind the glass, and overhead light beams.
- **Subtle Dynamic Follow**: Smooth critically-damped camera tracking (`lerp`) gently pans `+/- 1.6m` horizontally following the puck so the entire rink stays readable while adding broadcast excitement. On goals, camera zooms in gently (`~12%`) for `1.2s` before returning to center. (Locked still when `prefers-reduced-motion` is active.)

### 2P Camera: Fair Overhead "Top-Down POV"
- **Placement**: High overhead camera (`~84 deg` pitch, `FOV 36 deg`), slightly off pure 90 deg by `6 deg` so the 3D height of goal nets, chunky skater hats, boards, and jumping celebration hops remain unmistakably 3D while keeping spatial reading 100% fair and symmetric.
- **Adaptive Orientation (Fixes *Ice Rage*'s Cramped iPhone 2P Problem)**:
  - **Landscape (iPad & Desktop, `aspect >= 1.15`)**: Rink runs **Left vs Right** (P1 left controls, P2 right controls; zero upside-down controls).
  - **Portrait (iPhone / narrow mobile, `aspect < 1.15`)**: Camera rotates `90 deg` around Y so the rink runs **Bottom (P1) vs Top (P2)** filling the vertical screen cleanly! P1 controls sit at bottom; P2 controls sit at top rotated `180 deg` so two players sitting face-to-face across a phone have huge, non-overlapping touch zones.

### Hybrid Input Matrix
| Mode / Device | Movement | Action (Shoot / Charge / Bonk) |
|---|---|---|
| **Touch 1P (Default)** | Floating/anchored **Left Virtual Thumbstick** (`>= 110px` zone) | Large **Right Action Button** (`>= 72px` diameter, shows dynamic puck-shoot vs bonk icon) |
| **Touch 1P (Kids Assist ON)** | **1-Finger Drag Anywhere on Ice** (skater smoothly glides toward finger) | **Tap / Lift** shoots toward opponent net; bumping into rival auto-boings! |
| **Touch 2P** | Independent **Multi-Touch Pointer-ID** tracking: each player gets their own thumbstick + large Action button on their side | Full simultaneous multi-touch (`pointerId` isolated so P1 charging never interrupts P2 skating) |
| **Desktop 1P** | `WASD` or `Arrow Keys` | `Space` (tap shoot / hold charge / no-puck bonk) |
| **Desktop 2P** | **P1**: `WASD` + `Space` (or `F`) | **P2**: `Arrow Keys` + `Enter` (or `M` / `ShiftRight`) |

---

## 4. Five 3D Arenas x Four Ambience Moods (20 Combinations)

Physics and rink bounds stay **100% identical and fair** across all 20 combinations; each combination transforms 3D architecture, pre-baked ice artwork, lighting, sky dome, particles, and procedural audio soundbeds!

### 5 Selectable 3D Arenas (`arenas.ts`)
| # | Arena ID | Name | Signature 3D Backdrop & Props (Instanced/Low-Poly) | Crowd & Audio Vibe |
|---|---|---|---|---|
| 1 | `toybox-stadium` | **Toybox Stadium** | Curved wood-and-enamel boards, giant 3D LED scoreboard, overhead stadium lamp bars, player benches | Cheering wooden peg-people fans, classic organ & loud goal horn |
| 2 | `pinewood-pond` | **Pinewood Pond** | Natural frozen lake edge, rustic log fence boards, cozy snow-roofed cabin with warm chimney smoke, layered pine forest | Smiling snowmen & woodland critters bobbing, crisp wind & sleigh-bell jingle |
| 3 | `candy-carnival` | **Candy Carnival** | Striped red-and-cream circus tents, pennant flag strings, floating pastel balloons, warm festoon bulb posts | Party-hat fans bouncing, joyful calliope/carousel chimes |
| 4 | `polar-igloo` | **Polar Igloo Bay** | Faceted glacial ice blocks, glowing snow igloos, red-and-white mini lighthouse beacon, snow banks | Waddling penguin colony flapping flippers on goals, crystalline marimba chime |
| 5 | `starlight-dome` | **Starlight Dome** | Transparent dome ribs arching over the rink, ringed toy planets & floating stars outside, glowing landing-pad boards | Tiny blocky toy robots waving antennae, playful retro-synth fanfare |

### 4 Selectable Ambience Moods (Mix-and-Match on Any Arena)
1. **`sunny`** (**Sunny Morning**): Crisp sky blue dome, bright warm sunlight (`#FFF6E5`), soft cool hemisphere bounce, upbeat outdoor clarity.
2. **`sunset`** (**Golden Sunset**): Apricot-to-amber sky gradient, warm golden key light (`#FFCC88`), cozy lavender-blue ambient shadow fill.
3. **`aurora`** (**Aurora Night**): Deep twilight sky dome + animated shader-free undulating ribbon strips of emerald/cyan aurora overhead + bright warm arena spotlights illuminating the glossy ice.
4. **`snowy`** (**Snowy Flurry**): Soft winter overcast sky, gentle pooled instanced snowfall drifting over the rink (`<= 80` particles), bright warm rink lanterns for crisp puck contrast.

---

## 5. Character Roster (6 Skaters + 4 Goalies) & Unlocks

Every character uses **unified sculpted toybox 3D geometry** (rounded bevel torso, expressive painted face atlas, distinct helmet/ears/hat silhouette, animated skating stride, tilt-into-turns, stick swing, and victory jump) so silhouettes read instantly from both Stand Fans POV and Top-Down POV.

### 6 Skaters (Visual 1-to-5 Star Bars for Speed / Shot / Bonk)
| ID | Name | Archetype | Speed | Shot | Bonk | Unlock Condition |
|---|---|---|---|---|---|---|
| `pip` | **Pip** (Red Helmet Chibi) | Balanced All-Rounder | 3 | 3 | 3 | Unlocked from start |
| `bibi` | **Bibi** (Blue Helmet Chibi) | Nimble Skater | 4 | 3 | 2 | Unlocked from start (instant P2 rival!) |
| `koko` | **Koko Bear** (Chunky Brown Bear) | Heavy Bonker | 2 | 3 | 5 | Clear Cup Round 2 (or 4 Stars) |
| `mimi` | **Mimi Cat** (Orange Tabby Skater) | Lightning Speedster | 5 | 2 | 3 | Clear Cup Round 3 (or 7 Stars) |
| `pogo` | **Pogo Penguin** (Knit-Beanie Penguin) | Precision Sniper | 3 | 5 | 2 | Clear Cup Round 4 (or 10 Stars) |
| `rexy` | **Rexy Dino** (Green Dino Champ) | Final Cup All-Star | 4 | 4 | 4 | Win Cup Round 5 Boss (or 14 Stars) |

### 4 Selectable AI Goalies
| ID | Name | Silhouette & Strength | Unlock Condition |
|---|---|---|---|
| `wally` | **Wally Walrus** | Wide cozy sweater + tusks (Wide Block Coverage) | Unlocked from start |
| `frosty` | **Frosty Snowman** | Carrot nose + top hat (Soft Friendly Rebounds) | Unlocked from start |
| `santa` | **Captain Santa** | *Ice Rage* tribute! Red cap + bell jingle (Fast Lateral Slide) | Clear Cup Round 2 (or 5 Stars) |
| `bobo` | **Bobo Panda** | Bamboo helmet + bouncy hop (Super Quick Reflexes) | Clear Cup Round 4 (or 11 Stars) |

*(Parent Gate includes a 1-tap **"Unlock All Characters & Arenas"** button for families who want everything open immediately!)*

---

## 6. Performance & Offline Asset Optimization Architecture (60 FPS Target)

To guarantee smooth, cool-running **60 FPS** on iPhone, iPad, and Desktop without battery drain or stutter, we enforce a strict **pre-baked static asset + low-draw-call** budget:

### A. Pre-Baked Offline Static Assets in Repo (`public/assets/ice-bonk/`)
Instead of regenerating complex Canvas2D textures at runtime on every mount or every frame, we generate compact, compressed PNG texture sheets **once** via a deterministic Node build script (`scripts/bake-ice-bonk-assets.mjs`) and **commit them to the repo** under `public/assets/ice-bonk/`:
- `ice-toybox.png`, `ice-pond.png`, `ice-carnival.png`, `ice-igloo.png`, `ice-space.png` (`512x256` PNGs, ~20 to 35 KB each): crisp painted ice surface, subtle frost grain, red/blue lines, goal creases, and arena center medallion.
- `boards-atlas.png` (`512x256` PNG): tiled rink boards, wood grain, painted stripes, bumper pads, and scoreboard casing texture.
- `characters-atlas.png` (`512x512` PNG): unified UV texture atlas holding all cute faces (happy, focused, dizzy, cheering), jersey stripes, fur/scale patterns, and skate details.
- `particles-atlas.png` (`256x128` PNG): 4x2 sprite atlas (snow puff, dizzy star, fire burst, rainbow sparkle, boing ring, snowflake, confetti, ice scratch mark).
- `sky-sunny.png`, `sky-sunset.png`, `sky-aurora.png`, `sky-snowy.png` (`256x256` PNGs): smooth sky gradients & starfields.
- **Total Offline Asset Footprint**: Target **`< 400 KB`** across all PNGs combined.
- **100% Offline PWA Caching**: `vite.config.ts` already precaches `**/*.{js,css,html,svg,png,ico,woff2}` (`maximumFileSizeToCacheInBytes: 5 MB`), so every PNG in `public/assets/ice-bonk/` works offline automatically with zero config changes!
- **In-Memory Texture Cache (`assets.ts`)**: Textures load once per session into a shared cache with fallback procedural color if a load is ever delayed, avoiding redundant decoding when restarting matches or switching menus.

### B. Hard 3D WebGL Budgets (iOS Safari Safe)
| Metric | Hard Cap | Implementation Strategy |
|---|---|---|
| **Shadow Maps** | **0 real-time shadow maps** | `renderer.shadowMap.enabled = false`. Every skater, goalie, puck, and power-up uses a crisp pre-baked soft oval **contact shadow decal** on `y = 0.015` (scales/fades smoothly during jumps). |
| **Draw Calls / Frame** | **`<= 40` draw calls** | Arena crowd (60 to 80 spectators), pine trees, carnival flags, space stars, snow flakes, and pooled particles all use **`THREE.InstancedMesh`** (1 draw call per category). |
| **Triangles / Frame** | **`<= 16,000` tris** | Low-poly stylized chunky toy geometry (8 to 14 segment cylinders/spheres), zero subdivided high-poly meshes. |
| **Active Lights** | **`<= 3` lights** | 1 `HemisphereLight` + 1 `DirectionalLight` + 1 subtle ambience tint light. Zero per-frame light creation. |
| **Materials** | **Cheap Lambert/Phong only** | `MeshLambertMaterial` for toys/props/crowd; single `MeshPhongMaterial` (`shininess: 45`) for glossy ice sheen. Zero heavy PBR `MeshStandardMaterial` + envMaps. |
| **Pixel Ratio & Auto-Scaler** | **Max DPR `1.75` mobile / `2.0` desktop** | Built-in **Adaptive Resolution Guard**: tracks rolling 60-frame avg; if frame time > `22ms` for `1.5s`, smoothly steps pixel ratio down (`1.75 -> 1.35 -> 1.0`) and trims snowfall count by 50% so gameplay NEVER lags! |
| **Ice Skate Scratches** | **Max `40` pooled quads** | Zero per-frame dynamic CanvasTexture redraws! Skate skid marks are a lightweight pre-allocated **ring buffer of `40` flat alpha quads** (`InstancedMesh`) fading over `3.5s`. |
| **Per-Frame Allocations** | **Zero `new` in `update()`** | Pre-allocated scratch `Vector3`/`Matrix4`/`Color` instances + fixed-size particle pool (`100` max) + pure numeric `engine.ts` state. |
| **Context Lifecycle** | **1 shared `WebGLRenderer`** | Strictly tracked via `DisposalRegistry` (same proven pattern as `src/games/discovery-world/three/shared.ts`); full GPU memory cleanup on exit to Hub and clean recovery on `webglcontextlost`. |

---

## 7. Procedural Web Audio Architecture (`audio.ts` & `music.ts`)

100% offline procedural Web Audio API (matching KiddoPlay's zero-MP3, zero-TTS standard), respecting global `AudioSettings` (`muted`, `sfxEnabled`, `musicEnabled`) and `iceBonkSettings.bgmEnabled`:
- **Reactive Gameplay SFX (`audio.ts`)**:
  - **Skate Carve**: Subtle bandpass-filtered white noise burst triggered only during sharp turns/braking (scaled by turn impulse).
  - **Stick-on-Puck Clack**: Crisp wooden woody-knock transient + filtered click.
  - **Slapshot Charge Hum**: Smooth rising triangle/sine pitch ramp while holding Action (`220Hz -> 580Hz`), snapping into a punchy bass-thump + *whoosh!* on release.
  - **Comic Boing & Dizzy Tweet**: Bouncy pitch-bent sine *boing!* + 3 cute chirping glockenspiel notes for spinning dizzy stars.
  - **Board Thump & Goalpost Ding**: Hollow wooden board thud vs metallic bell *DING!* on post hits.
  - **Goal Horn & Crowd Wave**: Classic dual-detuned brass foghorn (`146Hz + 185Hz` brass sawtooth through warm lowpass) + rising pink-noise crowd cheer swell + happy 4-bar **Stadium Organ** fanfare!
  - **Power-Up Pickup & Freeze**: Sparkly rising arpeggio, frosty crystal chime (Ice Cream Freeze), playful bass growl (Jumbo Puck).
- **Ambience Beds & 5 Arena BGM Loops (`music.ts`)**:
  - Subtle toggleable ambience texture matching the selected mood (gentle stadium murmur, pine breeze, carnival shimmer, icy crystal twinkle).
  - 5 upbeat, non-fatiguing 8-bar procedural melody loops (one per Arena) that duck softly (`-6 dB`) during goal horns and pause cleanly when backgrounded or muted.

---

## 8. File Architecture & KiddoPlay Integration

### New Files Owned by `ice-bonk` (`src/games/ice-bonk/`)
```text
scripts/
  bake-ice-bonk-assets.mjs     # Deterministic offline PNG baker (run once, assets committed)
public/assets/ice-bonk/        # Pre-baked static PNG textures & atlases (PWA offline cached)
  ice-{toybox,pond,carnival,igloo,space}.png
  boards-atlas.png
  characters-atlas.png
  particles-atlas.png
  sky-{sunny,sunset,aurora,snowy}.png
src/games/ice-bonk/
  index.ts                     # MiniGameDefinition export ('ice-bonk', 24 Stars summary)
  types.ts                     # Engine state, config, roster, arena, ambience, input types
  catalog.ts                   # 5 Arenas, 4 Ambiences, 6 Skaters, 4 Goalies, 5 Cup Rounds
  engine.ts                    # Pure 60Hz deterministic hockey physics, AI, Bonk Battle, Power-Ups
  engine.test.ts               # Comprehensive Vitest suite (physics, corners, bonk, AI, OT, Cup)
  assets.ts                    # Static PNG TextureLoader cache + fallback + DisposalRegistry
  models.ts                    # Chunky 3D toy skaters, goalies, puck, power-ups, charge arrow
  arenas.ts                    # 5 modular 3D arenas, instanced crowd/props, 4 ambience presets
  camera.ts                    # 1P Stand Fans POV + 2P Adaptive Top-Down POV + goal zoom
  renderer.ts                  # WebGLRenderer orchestrator, pools, blob shadows, adaptive DPR
  audio.ts                     # Procedural Web Audio reactive gameplay SFX & goal horn
  music.ts                     # 5 Arena procedural BGM loops + 4 Ambience soundbeds
  controls.ts                  # Multi-touch virtual sticks/buttons, 1-Finger Kids Assist, Keyboard
  icons.ts                     # Custom geometric SVG icons + Hub card art (zero emojis)
  IceBonkMenuView.ts           # Mode picker (1P Quick, 1P Cup, 2P Face-Off), Arena/Ambience/Roster UI
  IceBonkPlayView.ts           # Live 3D viewport, HUD scoreboard, pause modal, victory/rematch overlay
  styles.css                   # Scoped `ib-*` styles, Light/Dark verified tokens, responsive layout
```

### Core KiddoPlay Touchpoints (Minimal & Strict)
1. [src/core/types.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/types.ts): Add `IceBonkProgress`, `IceBonkSettings`, and fields on `ProfileData` + `AppStorageState`.
2. [src/core/storage.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/storage.ts) & [src/core/storage.test.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/storage.test.ts): Default state migration (backward-compatible with existing profiles!), star/cup/unlock mutators, `unlockAllIceBonk()`, and storage tests.
3. [src/core/registry.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/registry.ts): Append `iceBonkGame` as Mini-Game #15.
4. [src/ui/categories.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/ui/categories.ts): Add `'ice-bonk'` to the `'action'` (*Action and Speed*) shelf.
5. [src/styles/main.css](file:///Users/mekari/Documents/personal_project/mini-games/src/styles/main.css): `@import '../games/ice-bonk/styles.css';`.
6. [src/ui/parent/games.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/ui/parent/games.ts): Add Ice Bonk Parent Gate card with 3 toggles: **Kids Assist (1-Finger)**, **Arena Music (BGM)**, and **Unlock All Characters & Arenas**.
7. [DESIGN.md](file:///Users/mekari/Documents/personal_project/mini-games/DESIGN.md): Register `ice-bonk` dials, motif, prefix (`ib-`), and verified Light/Dark palette row.

---

## 9. Multi-Agent Execution & Model Allocation Plan

When you approve this plan, implementation runs in **3 structured phases** using specialized subagents matched by **task complexity, effort, and model tier**:

### Phase 1: Foundation Contracts & Offline Asset Baking (Coordinator + Asset Bake)
- **Coordinator (High / Pro-tier)**:
  - Wire `types.ts`, `catalog.ts`, `src/core/types.ts`, `src/core/storage.ts`, `src/core/registry.ts`, `src/ui/categories.ts`, `src/ui/parent/games.ts`, and `DESIGN.md` so every specialist builds against locked TypeScript contracts.
  - Run `scripts/bake-ice-bonk-assets.mjs` to generate and verify all pre-baked static PNGs under `public/assets/ice-bonk/` (`< 400 KB` total).

### Phase 2: Parallel Specialist Implementation (4 Subagents in Parallel)
| Specialist Role | Owned Files | Model & Effort Tier | Why This Model Tier |
|---|---|---|---|
| **1. Core Engine & Physics Engineer** | `engine.ts`, `engine.test.ts` | **`pro` (High)** | Complex 2D/3D-mapped collision math (rounded corners, goal crease arcs, own-goal soft rebound, slapshot charge + aim assist, AI skater + AI goalie steering, Bonk Battle, 4 power-ups, 35+ Vitest unit tests). |
| **2. 3D Art, Models & Arena Engineer** | `assets.ts`, `models.ts`, `arenas.ts`, `camera.ts`, `renderer.ts` | **`pro` (High)** | High-craft Three.js toybox geometry, UV mapping to pre-baked PNG atlases, 5 arenas x 4 ambiences, `InstancedMesh` crowd & pools, 1P Stand Fans vs 2P Adaptive Top-Down camera rig, blob shadows, adaptive DPR, and zero-leak `DisposalRegistry`. |
| **3. Sound & Ambience Engineer** | `audio.ts`, `music.ts` | **`flash` (Medium)** | Clean, self-contained Web Audio procedural synthesis domain (reactive SFX, goal horn, crowd swell, stadium organ, 4 ambience beds, 5 arena loops) with clear interfaces and zero DOM/Three.js coupling. |
| **4. Game UI, Controls & Antislop Craft Engineer** | `icons.ts`, `controls.ts`, `IceBonkMenuView.ts`, `IceBonkPlayView.ts`, `styles.css`, `index.ts` | **`pro` (High)** | Strict `antislop` (`DURING`) & `DESIGN.md` compliance, custom geometric SVG silhouettes, non-reader visual UX, multi-touch pointer-ID isolation for 2P portrait/landscape, keyboard accessibility (R-32, R-39), and Light/Dark verified styling. |

### Phase 3: Integration, Performance Audit & Anti-Slop Delivery Gate
- **Coordinator + QA Verification Agent (`flash` / Medium)**:
  1. Connect all modules and resolve any interface/type edges.
  2. Run `pnpm test` (all existing KiddoPlay tests + new `engine.test.ts` & `storage.test.ts` cases) and `pnpm build` (verify clean TypeScript compile + PWA precache bundle size).
  3. Launch live dev server and verify via browser at **`390x844` (iPhone Portrait)**, **`1024x768` (iPad Landscape)**, and **`1440x900` (Desktop)** in both **Light** and **Dark** themes:
     - 1P Stand Fans POV & 2P Top-Down POV (landscape & portrait rotation).
     - Click-through every interactive control (mode tabs, Arena x Ambience pickers, Skater/Goalie carousel, Power-Up toggle, Cup bracket, Pause/Escape, Rematch, Parent Gate toggles) with **0 console errors** and **0 horizontal overflow**.
     - Verify live WebGL telemetry (**`< 45` draw calls**, **stable 60 FPS**, **0 shadow maps**, clean unmount disposal).
     - Verify `prefers-reduced-motion: reduce` stops decorative loops.
     - Complete full **Anti-Slop Delivery Gate** report element-by-element before handoff.

---

## 10. Open Sign-Off Checklist

Before any code is written, confirm you are happy with:
- [x] Title & Motif: **Ice Bonk** (`ice-bonk`, `ib-`), Arena Scoreboard & Rink Boards
- [x] Modes: **1P Quick Match**, **1P 5-Round Forgiving Cup**, **2P Face-Off** (*Classic Goals* & *Bonk Battle*) + **Power-Ups ON/OFF**
- [x] Dual POV: **1P Stand Fans POV** (dynamic broadcast grandstand) & **2P Top-Down POV** (adaptive Landscape/Portrait)
- [x] Content: **5 Arenas x 4 Ambiences**, **6 Skaters + 4 AI Goalies**, **24 Stars** on Hub
- [x] Optimization: **Pre-baked static PNG assets in `public/assets/ice-bonk/`** (`< 400 KB`, PWA cached), **0 real-time shadow maps**, **`InstancedMesh` crowd/props**, **<= 40 draw calls**, **adaptive DPR scaler**
- [x] Multi-Agent Execution Plan: 4 Specialists (Engine `pro`, 3D Art `pro`, Sound `flash`, UI/Antislop `pro`) + QA Agent (`flash`)
