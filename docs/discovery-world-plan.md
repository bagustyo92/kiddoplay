# Discovery World (Game #13) — Implementation Plan

A bright, tactile, **Full 3D (Three.js)** science exploration & experiments mini-game for **KiddoPlay** (100% offline, ad-free, paywall-free, non-reader friendly PWA for iPad & iPhone), inspired by *Baby Panda's Discovery Games* with original KiddoPlay characters, procedural toy/clay 3D art, and 100% procedural Web Audio.

---

## 1. Locked Design Decisions

| Area | Decision |
| --- | --- |
| **Title & ID** | `Discovery World` (`id: 'discovery-world'`), registered as Mini-Game #13 in `src/core/registry.ts` (automatically triggers the Hub New Game announcement banner per profile) |
| **Avatar & Companion** | Selectable **Boy / Girl** child avatar (auto-switches outfits per zone: casual lab outfit in Human Body, spacesuit in Space Station, safety vest & hard-hat in Construction) accompanied by a floating **Mini-Bot** helper |
| **Visual Engine** | **Full 3D (Three.js)** across all 4 zones **plus** a **3D Diorama Hub** — single shared `WebGLRenderer` (`pixelRatio <= 2`, `ACESFilmicToneMapping`, explicit geometry/material/texture disposal on every scene switch & unmount) with bright low-poly toy/clay procedural geometry + painted `CanvasTexture` details |
| **Camera UX** | **Smart Guided Camera + Gentle Peek Tilt** — automatically frames every activity for both **iPad Landscape** and **iPhone Portrait**; dragging empty background gently tilts ±25° with soft spring-back so dragging organs, planets, food, or vehicle joysticks never fights the camera |
| **4 Open Worlds** | All 4 zones unlocked from the start (Free Exploration): **1) Human Body**, **2) Solar System**, **3) Life in Space**, **4) Construction World** |
| **Integrated Experiments** | **12 Science Experiments** embedded directly inside the 4 worlds (3 per world), tracked with collectible illustrated stamps and 1-line parent/early-reader facts in the **Discovery Journal** |
| **Progression & Meta** | **24 ★ Total** (`6 ★` per zone = 3 Main Activities + 3 Science Experiments) shown on Hub card + **12 Unlockable Explorer Costumes & Skins** unlocked automatically every `2 ★` (`2, 4, …, 24 ★`) in the **Explorer Wardrobe** |
| **Audio & Labels** | **100% Procedural Web Audio SFX + 4 Zone-Themed BGM loops** (zero TTS). All buttons & navigation are 100% icon-driven non-reader friendly; short object/fact labels default to **`ID`** and can be switched between **`ID / EN / Off`** in Parent Gate |
| **Parent Gate** | Label Language (`ID / EN / Off`, default `ID`), Discovery World BGM toggle (`On` default), **Toddler Assist** (`On` default — wider magnetic snap for organs/planets + tap-target auto-drive for vehicles), and **Unlock All 24 ★ & 12 Costumes** |

---

## 2. Detailed Zone Mechanics & 24-Star Blueprint

### 2.0 3D Diorama Hub (`hub`)
- 4 gently bobbing miniature 3D floating islands arranged cleanly in view:
  1. **Human Body Island** (pastel anatomy pedestal + beating mini heart & broccoli)
  2. **Solar System Island** (glowing Sun + orbiting mini Earth & ringed Saturn)
  3. **Space Station Island** (rotating metallic orbital station with solar wings)
  4. **Construction Island** (mini yellow excavator + stacked colorful blocks & crane)
- Tap any 3D island (or bottom quick-pill) to smoothly zoom into that zone.
- Top/corner icon controls: **Hub Back**, **Boy/Girl Avatar Toggle**, **📓 Discovery Journal** (with unseen badge dot), **🎒 Explorer Wardrobe** (with unseen badge dot), and **⚙️ Parent Gate**.

---

### 2.1 Zone 1 — Human Body (`human-body`, `6 ★`)
- **3D Visuals**: Friendly child character standing in a bright pastel science studio with a smooth translucent glass-toy torso cutaway showing glowing magnetic organ sockets.
- **Phase A — 5-Organ 3D Puzzle**:
  - Organs: **Mulut & Gigi** (`mouth`), **Kerongkongan** (`esophagus`), **Lambung** (`stomach`), **Usus Halus** (`small-intestine`), **Usus Besar** (`large-intestine`).
  - Drag (raycasted 3D ghost preview) or 1-tap from the tray (Toddler Assist) into matching glowing silhouettes; soft chime + bounce when snapped.
- **Phase B — Interactive Food Digestion Journey & Experiments**:
  - Food tray: **Brokoli 🥦**, **Apel 🍎**, **Burger 🍔**, **Ayam Goreng 🍗**, **Susu/Air 🥛**.
  - **Posture Toggle**: **🪑 Duduk Tenang** (*Calm Sit*) vs **🏃 Makan Sambil Lari** (*Eat While Running*).
  - Feed food to the mouth → camera smoothly tracks 3D chewing teeth → food bolus slides down esophagus → lands in **Stomach** (child taps/rubs stomach to churn!) → glowing nutrient stars absorb in **Small Intestine** → compact waste exits **Large Intestine** with a funny cartoon *poof/plop* celebration!
  - **Cause-and-Effect Visuals**:
    - *Broccoli / Apple*: fast, smooth digestion + bursts of bright green/gold vitamin energy stars + happy glowing avatar.
    - *Burger / Fried Chicken*: noticeably slower churning + floating cartoon grease bubbles needing extra stomach taps.
    - *Eating While Running*: avatar jogs in place, stomach wobbles with comical fizzy gas bubbles (*hiccup/burp!*), digestion pauses/slows until switched back to calm sitting.
- **6 Stars (`human-body`)**:
  - Main (3 ★): `body-puzzle` (Complete 5-Organ Puzzle), `body-healthy` (Digest a Healthy Meal), `body-journey` (Complete Full Digestion Journey)
  - Experiments (3 ★): `exp-broccoli-power` (*Tenaga Brokoli* — feed Broccoli/Apple while calm), `exp-burger-compare` (*Burger vs Brokoli* — observe both healthy & greasy food digestion), `exp-eat-running` (*Makan Sambil Lari* — feed any food while running mode is active)

---

### 2.2 Zone 2 — Solar System (`solar-system`, `6 ★`)
- **2 Smooth-Zoom 3D Modes** (1-tap top pill switcher: `🪐 Tata Surya` ↔ `🌍 Lab Bumi`):
- **Mode 1 — Arrange the 8 Planets**:
  - Glowing animated 3D Sun at center + 8 luminous circular orbit tracks with subtle size/color/ring silhouette hints (non-reader friendly).
  - Planets: **Merkurius, Venus, Bumi, Mars, Jupiter, Saturnus (with 3D rings), Uranus (tilted rings), Neptunus**.
  - Drag or tap planet from dock to its matching orbit ring (generous snap in Toddler Assist).
  - Once placed, planets orbit peacefully; tapping any placed planet zooms slightly and triggers a signature visual moment (Saturn ring shimmer, Jupiter swirling storm pulse, Mars dusty puff, Earth spinning wave) and marks it explored.
- **Mode 2 — Earth–Sun–Moon Zoom Lab**:
  - Camera smoothly glides to a close-up of Earth, directional Sunlight, and orbiting Moon:
    1. **Spin Earth (Rotation)**: Drag Earth horizontally (or tap Spin button) → smooth real-time transition between bright blue-green Day side and starry Night side with glowing golden **3D City Lights**!
    2. **Orbit Earth Around Sun (Revolution & 4 Seasons)**: Circular season slider / drag Earth around Sun → axial tilt changes sunlight angle and dynamically shifts Earth's 3D surface across **Semi 🌸, Panas ☀️, Gugur 🍂, Salju ❄️** (blossoms, lush green, amber foliage, snowy white polar caps expanding).
    3. **Orbit Moon (Moon Phases & Solar Eclipse)**: Drag Moon around Earth → live 2D/3D Moon Phase pip indicator updates (**Bulan Baru → Sabit → Separuh → Purnama**); aligning Moon directly between Sun and Earth triggers a dramatic **Gerhana Matahari** (solar corona ring + shadow spot on Earth + awe chime!).
- **6 Stars (`solar-system`)**:
  - Main (3 ★): `solar-planets` (Arrange All 8 Planets), `solar-day-night` (Explore Day & Night Rotation), `solar-seasons` (Cycle All 4 Seasons)
  - Experiments (3 ★): `exp-moon-phases` (*Siklus Fase Bulan* — observe 4 distinct phases), `exp-solar-eclipse` (*Gerhana Matahari* — align Moon between Sun & Earth), `exp-planet-secrets` (*Rahasia 8 Planet* — tap all 8 placed planets to see their traits)

---

### 2.3 Zone 3 — Life in Space (`space-station`, `6 ★`)
- **3 Connected 3D Space Station Modules** (switch by tapping glowing **3D Hatch Doors** or the 3-icon module bar):
  - **Zero-G Controls**: Tap or drag anywhere in the cabin to float the spacesuit avatar gently with mini puff thrusters and playful slow spin — never falls, never gets stuck.
- **Module 1 — Core Cabin (`core`)**:
  - **Vertical Sleep Bag**: Float avatar into the strapped sleeping bag → straps buckle, lights dim to cozy starlight, floating *Zzz* bubbles appear.
  - **Elastic Treadmill**: Float onto treadmill → elastic bungee straps clip on, astronaut jogs happily in zero-G with energy sparks.
  - **Zero-G Water Bubble Experiment**: Tap/squeeze the floating water pouch → releases 6–8 glossy translucent 3D water spheres floating around the cabin; dragging/nudging bubbles into each other merges them with juicy wobble physics (`r_new = cbrt(r1³ + r2³)`) into one **Giant Floating Water Sphere**, which the astronaut then slurps with a straw!
- **Module 2 — Manned Spacecraft (`manned`)**:
  - **Zero-G Space Meal**: Tap snack pouch → mini food bites float out; float/tap to catch drifting bites in mid-air before they drift away!
  - **Control Panel & Cupola Window**: Tap glowing console switches to send radar rings to satellites, and tap the panoramic **Cupola Window** to peek out at the slowly rotating 3D Earth below with passing clouds and aurora sparkles.
- **Module 3 — Cargo Spacecraft (`cargo`)**:
  - **Zero-G Cargo Unloading**: Push/drag 3 color-coded floating supply crates into matching magnetic bay slots (zero-G drift + gentle magnetic lock).
  - **Mini-Satellite Launch**: Tap airlock release button to deploy a spinning 3D mini-satellite with unfolding solar panels out into space!
- **6 Stars (`space-station`)**:
  - Main (3 ★): `space-core-routine` (Sleep & Exercise in Core Cabin), `space-manned-work` (Eat & Operate Radar in Manned Capsule), `space-cargo-mission` (Unload Cargo & Launch Mini-Satellite)
  - Experiments (3 ★): `exp-water-bubbles` (*Bola Air Zero-G Menyatu* — merge 4+ floating water droplets into a giant sphere), `exp-floating-food` (*Tangkap Makanan Melayang* — catch floating zero-G meal bites), `exp-cupola-earth` (*Bumi dari Cupola* — observe Earth & trigger aurora/radar pulse from the Cupola window)

---

### 2.4 Zone 4 — Construction World (`construction`, `6 ★`)
- **3-Stage World-Building Project Loop** (children can also freely jump between all 3 vehicles anytime via bottom vehicle icons; completing all 3 stages unlocks/cycles 3 distinct city projects: **Taman Bermain 🎠**, **Menara Sains 🔭**, **Taman Kincir 🌬️**):
- **Dual Kid-Friendly Controls**:
  - **Left/Bottom-Left**: Floating 1-finger virtual joystick (smooth forward/turn steering).
  - **Right**: Big pulsing Action Button (**Keruk / Dorong / Kait-Lepas**).
  - **Toddler Assist (`On` by default)**: Tapping directly on any glowing target (cracked building, rock pile, crane block) smoothly auto-drives/aligns the vehicle so ages 3–4 never get stuck steering!
- **Vehicle 1 — 🚜 Excavator (`excavator`)**:
  - Articulated 3D yellow toy excavator (rotating cab, boom, stick, scoop bucket).
  - Drive near the cracked, tilted unsafe building → operate scoop arm to knock down loose 3D wall blocks with safe, bouncy tumbling physics and dust puffs until the unsafe structure is cleared.
- **Vehicle 2 — 🚧 Bulldozer (`bulldozer`)**:
  - Chunky 3D tracked bulldozer with wide front blade.
  - Drive into scattered 3D rocks and dirt mounds to push them into the glowing dump chute → terrain visibly flattens from bumpy rocky earth into a smooth concrete-ready pad!
- **Vehicle 3 — 🏗️ Tower Crane (`crane`)**:
  - Tall rotating 3D crane with swinging trolley, cable, and glowing electromagnetic hook.
  - Swing boom + lower/raise hook to pick up Foundation, Wall, Roof, and Landmark Topper blocks and snap them onto the building pad → finished landmark comes alive (spinning Ferris wheel/windmill, twinkling observatory dome, confetti celebration!).
- **Construction Science Experiments**:
  - **Foundation Experiment (`exp-foundation-test`)**: Toggle/try placing a building block while ground is still rocky/uneven (block tilts & wobbles comically!) vs. after Bulldozer flattens it (locks solid with green level-bubble!).
  - **Crane Load Balance Experiment (`exp-crane-load`)**: Lift a **Light Foam/Wood Crate** (lifts fast, crane stays steady) vs. a **Heavy Steel Beam** (crane counterweight shifts, cable hums, slow steady lift — shows how counterweights & cables handle weight!).
  - **3 City Projects (`exp-three-projects`)**: Build all 3 city landmarks (*Taman Bermain*, *Menara Sains*, *Taman Kincir*).
- **6 Stars (`construction`)**:
  - Main (3 ★): `build-excavator` (Demolish Unsafe Building), `build-bulldozer` (Clear Rocks & Dirt), `build-crane` (Build a New City Landmark)
  - Experiments (3 ★): `exp-foundation-test` (*Uji Fondasi Rata vs Miring*), `exp-crane-load` (*Uji Beban Ringan vs Berat di Crane*), `exp-three-projects` (*Bangun 3 Proyek Kota*)

---

## 3. Core Architecture & File Map

### 3.1 Core Integrations (Existing Files)
- `src/core/types.ts` — Add `DiscoveryZoneId`, `DiscoveryAvatarGender`, `DiscoveryLabelLang`, `DiscoveryCosmeticSlot`, `DiscoveryEquippedCosmetics`, `DiscoveryWorldProgress`, `DiscoveryWorldSettings`; extend `ProfileData` (`discoveryWorld`) and `AppStorageState` (`discoveryWorldSettings`).
- `src/core/storage.ts` — Bump `CURRENT_VERSION` (`14 → 15`), add default factory/sanitizer, backward-compatible migration from v1–v14, and actions (`recordDiscoveryStar`, `setDiscoveryAvatar`, `equipDiscoveryCosmetic`, `markDiscoveryJournalSeen`, `markDiscoveryCosmeticsSeen`, `setDiscoveryWorldSettings`, `unlockAllDiscoveryWorld`).
- `src/core/storage.test.ts` — Add Vitest coverage for v14 → v15 migration, idempotent star & auto-cosmetic unlocking every `2 ★`, avatar/cosmetic equipping, settings persistence, and Parent Gate unlock-all.
- `src/ui/icons.ts` — Append `renderDiscoveryWorldCardArtSvg()` (vibrant cartoon globe surrounded by a smiling Saturn, mini rocket, heart/leaf, and toy yellow excavator).
- `src/core/registry.ts` — Append `discoveryWorldGame` to `MINI_GAMES`.
- `src/ui/ParentGateModal.ts` & `src/main.ts` — Wire Discovery World Parent Gate controls (`Label Language: ID / EN / Off`, `Discovery Music` toggle, `Toddler Assist` toggle, `Unlock All 24 ★ & 12 Costumes` button).
- `src/styles/main.css` — Append responsive `.dw-*` styles (HUD top/bottom bars, mode switchers, virtual joystick, action button, non-reader badge pills, Discovery Journal modal, Explorer Wardrobe modal, celebration banner — adaptive for iPad Landscape & iPhone Portrait).
- `README.md` — Add Game #13 (`Discovery World`) summary section.

### 3.2 New Game Module (`src/games/discovery-world/`)
```text
src/games/discovery-world/
├── index.ts                       # MiniGameDefinition export (id: 'discovery-world', 24 ★ summary)
├── types.ts                       # Shared scene controller, pointer, HUD, catalog & state contracts
├── catalog.ts                     # 4 Zones, 24 Stars (12 Main + 12 Experiments), 12 Cosmetics, ID/EN helpers
├── audio.ts                       # 100% Procedural Web Audio SFX + 4 gentle zone BGM loops (zero TTS)
├── DiscoveryWorldView.ts          # Shared WebGLRenderer host, RAF loop, HUD overlay, joystick, scene router
├── JournalModal.ts                # Discovery Journal (12 Experiment cards, stamps, 1-line ID/EN facts)
├── WardrobeModal.ts               # Explorer Wardrobe (Boy/Girl toggle + 12 unlockable cosmetics & vehicle skins)
├── three/
│   └── shared.ts                  # DisposalRegistry, procedural CanvasTextures, ChildAvatar, MiniBot, SmartCameraRig, BurstParticles
└── scenes/
    ├── dioramaHubScene.ts         # 3D Diorama Hub (4 floating interactive islands)
    ├── humanBodyLogic.ts          # Pure state machine & digestion/experiment rules (unit-tested)
    ├── humanBodyLogic.test.ts
    ├── humanBodyScene.ts          # Three.js Human Body scene (glass torso, 5 organs, food spline, sit/run)
    ├── solarSystemLogic.ts        # Pure orbit snapping, rotation/season/moon-phase/eclipse math (unit-tested)
    ├── solarSystemLogic.test.ts
    ├── solarSystemScene.ts        # Three.js Solar System + Earth-Sun-Moon zoom lab
    ├── spaceStationLogic.ts       # Pure 3-module state, zero-G water bubble merge physics, routines (unit-tested)
    ├── spaceStationLogic.test.ts
    ├── spaceStationScene.ts       # Three.js 3-module Space Station (Core, Manned, Cargo)
    ├── constructionLogic.ts       # Pure 3-stage project state, vehicle physics, foundation/load tests (unit-tested)
    ├── constructionLogic.test.ts
    └── constructionScene.ts       # Three.js Excavator, Bulldozer, Tower Crane + 3 City Landmarks
```

### 3.3 Shared Scene Contract (`DiscoverySceneController`)
Every 3D scene (`dioramaHubScene`, `humanBodyScene`, `solarSystemScene`, `spaceStationScene`, `constructionScene`) implements one clean interface in `types.ts` so `DiscoveryWorldView.ts` can swap scenes cleanly on the **single shared `WebGLRenderer`**:
- `mount(scene: THREE.Scene, camera: THREE.PerspectiveCamera, ctx: DiscoverySceneContext): void`
- `update(dt: number, elapsed: number): void`
- `onResize(width: number, height: number, isPortrait: boolean): void`
- `onPointerDown / onPointerMove / onPointerUp(ev: DiscoveryPointerEvent): void`
- `onHudAction(actionId: string, payload?: unknown): void`
- `onJoystick?(dx: number, dy: number, active: boolean): void`
- `onSettingsChange?(settings: DiscoveryWorldSettings, progress: DiscoveryWorldProgress): void`
- `dispose(): void` (calls `disposal.disposeAll()` and clears scene children)

---

## 4. Sub-Agent Delegation Plan & Effort Allocation

To maximize implementation speed, code quality, and avoid context overload, execution is organized into **4 sequential waves** with **strictly disjoint file ownership** in parallel waves and model/effort levels matched to each task's complexity:

### Wave 1 — Foundation & Shared Contracts *(Sequential, 1 Sub-Agent)*
| Agent | Role | Model / Effort | Owned Files | Deliverable & Gate |
| --- | --- | --- | --- | --- |
| **Agent A** | Foundation & 3D Core Architect | `pro` *(High effort)* | `src/core/types.ts`, `src/core/storage.ts`, `src/core/storage.test.ts`, `src/games/discovery-world/types.ts`, `src/games/discovery-world/catalog.ts`, `src/games/discovery-world/three/shared.ts` | Locks storage v15 migration + tests, full 24-star/12-cosmetic catalog, `DiscoverySceneController` contract, `DisposalRegistry`, `SmartCameraRig`, `createChildAvatarMesh`, `createMiniBotHelperMesh`, and procedural textures. **Gate**: `pnpm test src/core/storage.test.ts` and `npx tsc --noEmit` green before Wave 2 starts. |

### Wave 2 — 4 Independent 3D Worlds + Audio/Hub/Card Art *(5 Sub-Agents in Parallel)*
All 5 agents run simultaneously against the locked Wave 1 contracts with **zero overlapping files**:

| Agent | Role | Model / Effort | Owned Files | Deliverable & Gate |
| --- | --- | --- | --- | --- |
| **Agent B** | Human Body 3D Engineer | `pro` *(High effort)* | `src/games/discovery-world/scenes/humanBodyLogic.ts`, `humanBodyLogic.test.ts`, `humanBodyScene.ts` | 3D glass torso + 5 organs puzzle (drag & tap) + 5 foods digestion journey + stomach churn + Sit vs. Run toggle + 3 experiments + unit tests. |
| **Agent C** | Solar System 3D Engineer | `pro` *(High effort)* | `src/games/discovery-world/scenes/solarSystemLogic.ts`, `solarSystemLogic.test.ts`, `solarSystemScene.ts` | 8 textured 3D planets + Saturn/Uranus rings + orbit snap + planet tap secrets + smooth zoom Earth–Sun–Moon Lab (Day/Night city lights, 4 Seasons, Moon Phases, Solar Eclipse) + unit tests. |
| **Agent D** | Space Station 3D Engineer | `pro` *(High effort)* | `src/games/discovery-world/scenes/spaceStationLogic.ts`, `spaceStationLogic.test.ts`, `spaceStationScene.ts` | 3 connected 3D modules (Core, Manned, Cargo) + hatch transitions + zero-G float + water-bubble merge physics + sleep/treadmill/pouch/radar/Cupola/cargo/satellite + unit tests. |
| **Agent E** | Construction World 3D Engineer | `pro` *(High effort)* | `src/games/discovery-world/scenes/constructionLogic.ts`, `constructionLogic.test.ts`, `constructionScene.ts` | Articulated 3D Excavator, Bulldozer, Tower Crane + dual joystick/tap-target controls + 3 rotating landmarks + foundation & crane load experiments + unit tests. |
| **Agent F** | Audio, Hub Diorama & Card Art Engineer | `inherit` *(Medium effort)* | `src/games/discovery-world/audio.ts`, `src/games/discovery-world/scenes/dioramaHubScene.ts`, `src/ui/icons.ts` (append `renderDiscoveryWorldCardArtSvg` only) | Procedural Web Audio SFX (chew, bubble merge, rocket whoosh, planet chime, excavator/crane hum, star fanfare) + 4 zone BGM loops + 3D 4-island Diorama Hub + KiddoPlay Hub SVG card art. |

> **Why `pro` for Agents A–E and `inherit` for Agent F?**
> Agents A–E build coupled 3D Three.js raycasting, articulated geometry, physics/math state machines, and unit tests where spatial reasoning and edge-case precision directly determine toy-like game feel. Agent F focuses on well-bounded procedural audio synthesis, a static-layout diorama hub, and SVG icon art where standard/medium effort is fast and accurate.

### Wave 3 — Shell UI, Modals & App Integration *(1 Sub-Agent or Main Coordinator)*
| Agent | Role | Model / Effort | Owned Files | Deliverable & Gate |
| --- | --- | --- | --- | --- |
| **Agent G** | Shell UI & KiddoPlay Integrator | `inherit` *(Medium effort)* | `src/games/discovery-world/DiscoveryWorldView.ts`, `JournalModal.ts`, `WardrobeModal.ts`, `index.ts`, `src/core/registry.ts`, `src/ui/ParentGateModal.ts`, `src/main.ts`, `src/styles/main.css`, `README.md` | Wires shared `WebGLRenderer` host + HUD controls + floating joystick + star toast celebrations + Discovery Journal & Wardrobe modals + Parent Gate section + responsive iPad/iPhone CSS + README update. |

### Wave 4 — Full Verification, Smoke Testing & Polish *(1 Sub-Agent + Main Coordinator)*
| Agent | Role | Model / Effort | Scope | Deliverable & Gate |
| --- | --- | --- | --- | --- |
| **Agent H** | QA & Visual Verifier | `flash` *(Light/Fast for automated checks)* + Coordinator targeted fixes | Full workspace (read/run commands + targeted fixes) | 1. Run `pnpm test` (all core + 4 scene logic test suites pass).<br>2. Run `pnpm build` (`tsc --noEmit && vite build` clean, PWA precache under 5 MB limit).<br>3. Audit WebGL resource disposal (`dispose()` on every scene switch & unmount, zero console errors).<br>4. Live playtest check via Vite dev server in both **iPad Landscape** and **iPhone Portrait** viewports across Hub + all 4 3D scenes + Journal + Wardrobe + Parent Gate. |

---

## 5. Risk Mitigations & Quality Guardrails

1. **Single WebGL Context on iOS Safari**: iPad/iPhone Safari strictly caps active WebGL contexts (~8). `DiscoveryWorldView` creates **one** `THREE.WebGLRenderer` and swaps scene contents inside it, calling `scene.dispose()` on every switch and `renderer.dispose()` on `unmount()`.
2. **Zero Failure States & Toddler Accessibility**: No timers, no health/lives, no harsh buzzer sounds. Every drag interaction (organs, planets, food, cargo) also works with a simple 1-tap fallback when `toddlerAssist` is enabled, and idle visual hand/pulse cues appear after ~4s.
3. **Bundle Size & Offline PWA**: Zero external GLB/PNG/MP3 downloads — 100% procedural Three.js geometry, `CanvasTexture`, and Web Audio, keeping the entire PWA fast and 100% offline-ready.
4. **Clean Separation of Logic & Three.js**: Each world keeps its game rules, experiment detection, and physics math in pure TypeScript (`*Logic.ts`) with Vitest unit tests (`*Logic.test.ts`), cleanly decoupled from the WebGL mesh layer (`*Scene.ts`).
