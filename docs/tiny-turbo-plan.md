# Tiny Turbo — Implementation Plan

Kids-friendly 3D arcade racing mini-game for **KiddoPlay**, inspired by *Race Master 3D*, built procedurally in **Three.js** (100% offline PWA, zero external 3D/audio assets, non-reader UI).

---

## 1. Locked Design Decisions

| Area | Decision |
| --- | --- |
| **Title & ID** | `Tiny Turbo` (`id: 'tiny-turbo'`), registered in `src/core/registry.ts` |
| **Target Age & Tone** | Kids 3–5 years old; chunky bright Toy Karts with seated animal drivers (**Dino, Bunny, Fox** from active profile; AI rivals use other profiles + Bear, Panda, Cat) |
| **3D Track Style** | Procedural **point-to-point curved 3D tracks** (spline curves, hills/dips, jump ramps, glowing neon/rainbow tunnels, bouncy guardrails — impossible to fall off) |
| **Controls (Default)** | **Auto-Gas** + **1-finger relative drag** anywhere on screen to shift lateral road position (car auto-follows curves; auto-drift tilt + star sparks in corners) + optional big **⚡ Turbo** button (fills via coins/drift; never required to win) |
| **Controls (Parent Gate)** | `Toddler Assist` toggle (**default ON**: Auto-Gas + gentle centering assist + 50% slower moving hazards). **OFF** = *Race Master Mode* (hold anywhere = full throttle + steer, lift = smooth 55% anti-stall cruise, normal hazard speed) |
| **Desktop Controls** | `ArrowLeft`/`ArrowRight` or `A`/`D` steer, `Space` Turbo, hold `ArrowUp`/`W` for throttle when `Toddler Assist` is OFF |
| **Orientation** | Fully responsive **iPhone Portrait** & **iPad Landscape** (adaptive camera FOV & distance) |
| **Racing & Win Rules** | Friendly rubber-banding AI (3 rivals on normal stages; Boss + 2 rivals on Boss stages). Bumps = funny boing/spin + ~0.8s slowdown + brief i-frames (no crashes/explosions/fail screens). Finishing **always celebrates**: `1st = 3⭐`, `2nd = 2⭐`, `3rd+ = 1⭐` (≥1⭐ unlocks next stage) |
| **Worlds & Stages** | **4 Worlds × 4 Stages = 16 Tracks** (~35–45s per race); Stage 4 of each world is a **Boss Race** (1.35× crowned Boss car dropping slow telegraphed toy hazards) |
| **Garage & Economy** | Purely cosmetic, zero stat upgrades, direct 1-tap coin unlock (no gacha). **6 Toy Karts** (2 free + 4 bought with coins: `60 / 100 / 150 / 220`; ~25–45 coins/race). **6 Paints** & **4 Tire Trails** unlocked free from start |
| **HUD & Audio** | Non-reader HUD (position badge `🥇1`, progress bar to 🏁, coin count 🪙, `🔴🟡🟢` start lights). Web Audio SFX only — **no continuous engine drone** (short *vroom* on start/boost/drift + countdown, coin, bounce, splash, podium fanfare) |

---

## 2. File Map

### New Files (`src/games/tiny-turbo/`)
1. `types.ts` — World themes, track/obstacle definitions, kart/cosmetic types, runtime state & events.
2. `garage.ts` — 6 Toy Karts, 6 Paints, 4 Tire Trails, helper lookup functions & SVG previews.
3. `levels.ts` — 4 World themes + 16 handcrafted stage configs (curved geometry recipes, obstacle placements, Boss definitions).
4. `engine.ts` — Pure TypeScript simulation (no DOM/Three imports): track spline LUT builder, `sampleTrackAt(s)`, player/AI/Boss physics, rubber-banding, collisions, ramps, auto-drift, turbo meter, countdown & finish states.
5. `engine.test.ts` — Vitest unit tests covering track sampling, guardrail clamping, auto-gas vs hold-to-boost, ramps, boing slowdown, boss hazard drops, rubber-banding, and finish stars/coins.
6. `renderer.ts` — Procedural Three.js 3D renderer: curved road ribbon, guardrails, tunnels, ramps, boost pads, hazards, 6 procedural Toy Karts + animated animal drivers, drift sparks, tire trails, confetti, responsive Portrait/Landscape camera, full resource disposal.
7. `GarageModal.ts` — 1-tap visual Garage modal (car cards with coin unlock prices, paint swatches, trail chips, SVG previews).
8. `TurboMapView.ts` — World & Stage picker (4 world cards × 4 stage buttons, stars, coin pill, Garage button with affordable-car badge).
9. `TurboPlayView.ts` — Gameplay screen (canvas, touch drag + optional ⚡ Turbo button + keyboard listeners, non-reader HUD, `🔴🟡🟢` countdown, 0.5s finish slow-mo, Podium overlay with Next / Replay / Garage).
10. `index.ts` — Exports `tinyTurboGame: MiniGameDefinition`.

### Existing Files to Update
- [src/core/types.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/types.ts) — Add `TinyTurboProgress`, add `turbo: TinyTurboProgress` on `ProfileData`, add `tinyTurboToddlerAssist: boolean` on `AppStorageState`.
- [src/core/storage.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/storage.ts) — Bump `CURRENT_VERSION` (`5 → 6`), sanitize `turbo` & `tinyTurboToddlerAssist` (default `true`), add store methods (`recordTurboRun`, `unlockTurboCar`, `setTurboCosmetics`, `setTinyTurboToddlerAssist`, `unlockTurboLevelsUpTo`, `unlockAllTurboCars`).
- [src/core/storage.test.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/storage.test.ts) — Add tests for `TinyTurboProgress` persistence, coin unlock, migration from v5, and Parent Gate helpers.
- [src/core/audio.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/audio.ts) — Add `playCountdownBeep(isGo)`, `playEngineVroom(intensity)`, `playDriftSpark()`, `playGooSplash()`, `playRaceFinish()`.
- [src/ui/icons.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/ui/icons.ts) — Add `renderTinyTurboCardArtSvg()` (bright toy kart + checkered flag + rainbow road).
- [src/core/registry.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/registry.ts) — Register `tinyTurboGame` in `MINI_GAMES`.
- [src/ui/ParentGateModal.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/ui/ParentGateModal.ts) & [src/main.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/main.ts) — Pass `totalTurboLevels` & `allTurboCarIds`; add Tiny Turbo section (Toddler Assist toggle, Unlock World 2/3/4, Unlock All 16, Unlock All 6 Cars).
- [src/styles/main.css](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/styles/main.css) — Add responsive `.tt-*` styles for map, HUD, turbo button, countdown lights, garage modal, and podium overlay.

---

## 3. Core Technical Spec

### A. Storage Contract (`src/core/types.ts` & `storage.ts`)
```ts
export interface TinyTurboProgress {
  highestUnlockedLevel: number;           // default 1
  starsByLevel: Record<number, number>;   // 1..3 per stage
  highScoresByLevel: Record<number, number>; // best coins per stage
  coinBank: number;
  totalCoinsEarned: number;
  unlockedCarIds: string[];               // default ['classic', 'fire-truck']
  selectedCarId: string;                  // default 'classic'
  selectedPaintId: string;                // default 'sunny-red'
  selectedTrailId: string;                // default 'rainbow'
}
```
- `AppStorageState.tinyTurboToddlerAssist`: boolean, default `true`.
- Sanitizer preserves all existing v5 profile data seamlessly when upgrading to v6.

### B. Parametric Curved 3D Track (`engine.ts`)
- Define each track as piecewise curve/elevation control spans along arc-length `s ∈ [0, length]` (e.g. `length` = `1400–1950` units so ~35–45s at ~38–46 u/s).
- Pre-bake a uniform LUT (`step = 2.0` units) storing `{ s, x, y, z, tx, ty, tz, rx, rz, heading, curvature, halfWidth }`.
- `sampleTrackAt(s)` linearly interpolates between adjacent LUT points in $O(1)$.
- World position of any entity at `(s, lateralU, heightOffset)` is simply:
  `pos = center(s) + right(s) * lateralU + (0, heightOffset, 0)`.
- **Why this works cleanly**:
  - Steering only adjusts `lateralU`, clamped to `[-halfWidth + margin, +halfWidth - margin]` with gentle elastic bounce off guardrails.
  - Cars naturally follow curves without kids getting stuck on walls.
  - Camera smoothly tracks behind `center(s)` along tangent `(tx, tz)` with slight look-ahead (`s + 14`) and banking tilt on curves.

### C. Controls, Drift & Turbo (`engine.ts`)
- **Relative Drag**: Pointer delta X translates smoothly into lateral velocity / target `lateralU` (scaled inversely with viewport min-dimension so iPhone Portrait and iPad Landscape feel equally nimble).
- **Throttle**:
  - `toddlerAssist = true`: always accelerating at `1.0` base throttle + soft lane-assist nudge away from walls + `0.5×` moving hazard speed.
  - `toddlerAssist = false`: holding pointer (or `ArrowUp`/`W`) = `1.05` throttle; releasing = smooth ease down to `0.55` anti-stall cruise.
- **Auto-Drift**: Triggered automatically when `|curvature(s)| > 0.008` and moving fast → adds visual body yaw/roll, emits drift spark events, charges `turboCharge` (`0..100`).
- **Turbo (`⚡`)**:
  - Fills from collecting coins (`+8` each) and drifting (`+12/s`).
  - Tap ⚡ button (or `Space`) when `turboCharge >= 100` → `2.2s` boost (`1.38×` speed, rainbow flame/trail burst, FOV kick, temporary boing-proof shield against light props).

### D. 6 Core Track Toys
1. **Rainbow Boost Pads (`boost_pad`)**: Driving over gives `1.4s` speed surge (`1.35×`) + chevron glow SFX.
2. **Mega Jump Ramps (`ramp`)**: Launches car along arc (`vy` impulse + gravity) with airborne coin arcs above the ramp and bouncy squash-and-stretch on landing.
3. **Glowing Tunnels (`tunnel`)**: Procedural arched ribs with emissive rainbow/neon rings along `sStart..sEnd` (signature *Race Master 3D* spectacle).
4. **Bouncy Props (`foam_cone`, `beach_ball`)**: Lightweight props that scatter/fly away on impact with a playful *boing* and negligible slowdown (`0.95×` brief blip).
5. **Gentle Moving Hazards (`spin_gate`, `slide_bumper`, `rolling_ball`)**: Slow, well-telegraphed foam obstacles; hitting causes `0.8s` playful spin-boing + `0.55×` speed + `1.4s` invulnerability flash (never destroys car).
6. **Goo Puddles (`goo_puddle`)**: Colorful jelly/water puddles causing `0.72×` speed while inside + splash particles.

### E. 4 Worlds × 4 Stages (`levels.ts`)

| World | Theme | Visual Palette & Scenery | Toys Introduced | Stage 4 Boss |
| --- | --- | --- | --- | --- |
| **1 (1–4)** | **Sunny Speedway** | Bright sky, green hills, hot-air balloons, red/white curbs | Boost Pads, Ramps, Foam Cones, Rainbow Tunnel | **King Monster Truck** (drops bouncy cones) |
| **2 (5–8)** | **Beach Boardwalk** | Turquoise ocean, palm islands, wooden deck, beach balls | + Rolling Beach Balls, Water Splash Puddles | **Shark Buggy** (drops rolling beach balls) |
| **3 (9–12)** | **Candy Highway** | Pastel pink sky, giant donuts/lollipops, wafer curbs | + Spinning Foam Gates, Strawberry Goo Puddles | **Cupcake Dozer** (drops strawberry goo) |
| **4 (13–16)** | **Neon Galaxy** | Deep twilight indigo, glowing cyan/magenta neon ribs, stars | Full mix + Sliding Neon Bumpers + Long Neon Tunnels | **Astro Rocket Boss** (drops glowing star balls) |

### F. AI Rivals & Bosses (`engine.ts`)
- Normal stage: **3 AI rivals** (4 racers total). Boss stage: **1 Crowned Boss + 2 AI rivals**.
- Driver heads: excludes player's active `profileId`, rotates through remaining profiles + `bear`, `panda`, `cat`.
- **Friendly Rubber-Banding**: Each AI has a base speed factor (`0.90–1.01` scaled slightly by world). If `ai.s - player.s > 35`, ease AI down toward `0.82×`; if `ai.s - player.s < -45`, nudge AI up toward `1.10×`. Result: exciting pack racing where good driving reliably wins 1st without unfair blowouts.
- **Boss Behavior**: `1.35×` mesh scale, golden crown mesh, drops a slow telegraphed hazard every `5.5s` when ahead of the player (`toddlerAssist` extends interval to `8s`).

### G. Garage Roster (`garage.ts`)
- **6 Toy Karts**:
  1. `classic` — Classic Kart (`0` coins, unlocked)
  2. `fire-truck` — Fire Truck (`0` coins, unlocked)
  3. `monster-truck` — Monster Truck (`60` coins)
  4. `police` — Police Cruiser (`100` coins)
  5. `ice-cream` — Ice Cream Van (`150` coins)
  6. `rocket` — Rocket Racer (`220` coins)
- **6 Paints** (all free): `sunny-red`, `sky-blue`, `mint-green`, `bubblegum-pink`, `lemon-yellow`, `galaxy-purple`.
- **4 Tire Trails** (all free): `rainbow`, `bubbles`, `stars`, `sparks`.

### H. Audio (`src/core/audio.ts`)
- Reuse existing `playTap`, `playCoin`, `playBoostPad`, `playBumperBoing`, `playTrampoline`, `playStar`, `playVictory`, `playCapsulePop`.
- Add 5 short procedural Web Audio clips (no continuous engine drone):
  - `playCountdownBeep(isGo)` — warm tone ×3 + bright rising chord on GO!
  - `playEngineVroom(intensity)` — brief filtered sawtooth/triangle chirp (`0.18–0.32s`) on race start & Turbo activation.
  - `playDriftSpark()` — light crystalline shimmer tick (throttled).
  - `playGooSplash()` — soft bubbly pitch-bend pop.
  - `playRaceFinish()` — celebratory brass/chime arpeggio.

---

## 4. Implementation Sequence

1. **Core State & Audio**: Update `src/core/types.ts`, `src/core/storage.ts` (v6 + methods), `src/core/audio.ts`, and `src/core/storage.test.ts`.
2. **Data & Cosmetics**: Create `src/games/tiny-turbo/types.ts`, `garage.ts`, and `levels.ts` (4 worlds, 16 handcrafted stages).
3. **Pure Race Engine + Tests**: Create `src/games/tiny-turbo/engine.ts` and `engine.test.ts`; run `pnpm test` until green.
4. **Procedural 3D Renderer**: Create `src/games/tiny-turbo/renderer.ts` (curved road ribbon, guardrails, tunnels, ramps, 6 toy karts + 6 animal drivers, particles/trails, responsive Portrait/Landscape camera, clean disposal).
5. **UI Views & Garage**: Create `GarageModal.ts`, `TurboMapView.ts`, `TurboPlayView.ts`, and `index.ts`.
6. **Hub & Parent Gate Integration**: Update `src/ui/icons.ts`, `src/core/registry.ts`, `src/ui/ParentGateModal.ts`, `src/main.ts`, and `src/styles/main.css`.
7. **Verification**:
   - Run `pnpm test` (all existing + new unit tests pass).
   - Run `pnpm build` (`tsc --noEmit && vite build` clean with zero errors).
   - Quick browser/viewport sanity check in both Portrait (iPhone) and Landscape (iPad) layouts.
