# Tank Royale (Game #12) — Implementation Plan

A vibrant, stylized 2D turn-based artillery tank mini-game for **KiddoPlay** inspired by *Tank Stars*, built procedurally with **Canvas 2D** and **Web Audio** (100% offline PWA, ad-free, touch-first for iPad Landscape & iPhone Portrait, per-profile local storage).

---

## 1. Locked Design Decisions

| Area | Decision |
| --- | --- |
| **Title & ID** | `Tank Royale` (`id: 'tank-royale'`), registered as Mini-Game #12 in `src/core/registry.ts` (automatically triggers the Hub New Game announcement per profile) |
| **Tone & Visuals** | Stylized vibrant cartoon ala *Tank Stars* — cool, energetic, readable & acceptable for kids without being overly babyish (colorful cartoon "BOOM!" bursts, confetti/parachute eject on KO, zero gore). Crisp icons + concise numeric/short labels (`HP`, `45° · 75%`, wind speed, damage popups, levels) |
| **4 Game Modes** | 1) **Chapter Campaign** (`5 Chapters × 4 Stages = 20 Stages`, up to `60 ★` on Hub card), 2) **Expedition (Long-Run Survival)**, 3) **Quick Rumble** (custom Chapter, 1–7 enemies / up to 8 tanks, FFA or All-vs-Me), 4) **2-Player Pass-and-Play** (local 1v1 on one device) |
| **Multi-Tank Dynamics (Up to 8 Tanks)** | Mix per stage: early/duel stages focus on player (`1v1`, `1v2`), chaotic stages & Rumble run **Free-For-All (FFA)** with **up to 6–8 tanks** shooting each other with **Smart-Fair AI** (realistic nearest/low-HP/retaliation targeting, never ganging up unfairly on the player) |
| **Skip Turn & AI Tempo** | Optional **Skip Turn** button (player chooses to watch/wait → grants small tactical perk: mini-shield / `+8%` repair + lowers AI aggro). AI turns run briskly (`~1.2s` aim + fast flight) with an optional **`⏩` Fast-Forward** toggle so watching 6–7 AI tanks stay fun and snappy |
| **Controls & Aiming** | **Drag-to-Aim** anywhere near tank/screen + live **`Angle° · Power%`** readout + faded **Last-Shot ghost marker** + dynamic trajectory preview (longer in Chapter 1, shorter in higher chapters) + **Move Left/Right** with per-turn **Fuel** + **Destructible Terrain** |
| **Wind Physics** | Progressive by chapter: Chapter 1 calm (`0`), Chapter 2+ active wind with directional arrow, numeric strength, and drifting biome particles (leaves/sand/snow/embers/stardust); wind-immune weapons (*Plasma Laser*, *Ground Roller*) offer tactical counterplay |
| **Weapons & Supply Crates** | **3 Shared Base Weapons** (unlimited) + **2 Unique Special Weapons per Tank** (2–3 turn cooldown) + **mid-air Tap-to-Split** (with automatic fallback on apex/impact) + periodic parachute **Supply Crates** (Heal, Bonus Points, or Instant Special Recharge) |
| **5 Chapters & Terrain Gimmicks** | 1) **Green Valley** (gentle hills, calm), 2) **Desert Canyon** (soft sand = wider craters + desert wind), 3) **Frosty Peaks** (icy slopes with gentle slide + snow wind), 4) **Volcano Ridge** (steep cliffs + glowing lava pits = instant KO/burn + hot wind), 5) **Neon Moon** (low gravity = high/far arcs + solar wind) |
| **Camera & Arena Scaling** | Small stages (`2–3` tanks): fit-to-screen. Large stages (`4–8` tanks): wide battlefield (`2.0×–2.4×` screen width) with **Smart Auto-Camera** (focus active tank → follow flying projectile → brief impact zoom) + 1-finger sky pan + **`🗺️` Overview** zoom-out toggle |
| **Tanks, Skins & Randomizer** | **6 Unlockable Tank Chassis** (*Scout, Frosty, Blazer, Boing, Volt, Nova*) + **12 Vibrant Paint Skins** with **🎲 Randomize Skin** in Garage. Enemy tanks in 6–8 tank battles automatically spawn with randomized chassis + high-contrast skin palettes |
| **Upgrades & Economy** | **4 Global Garage Upgrades** (Cannon/Damage, Armor/HP, Engine/Fuel, Radar/Aim & Splash — Lv 1–5, applied to all tanks) + **Per-Tank Special Weapon Upgrade** (Lv 1–5). Points earned on every **Hit** (Direct Hit, Multi-Hit 2+ tanks, KO), boosted by **Combo Streak** (`×1 → ×2 → ×3`), plus **Varied Win Bonuses** (Chapter tier, enemies defeated, remaining HP stars, Rumble bonus). **Defeat still keeps all Hit points** |
| **Physics Edge Cases** | Self-damage = **50%**; falling into bottom pit / deep lava = **instant KO**; **no player turn timer**; visible **Health Bar** over every tank (green → yellow → red, animated trailing drain, floating `-DMG` numbers, smoke particles below 35% HP) |
| **Parent Gate** | Toggle Audio/BGM (global + Tank Royale BGM), **Easy Aim** (extended trajectory guide for younger players), **Unlock All Chapters & Tanks** |

---

## 2. File Map

### Core Integrations (Existing Files)
- `src/core/types.ts` — Add `TankRoyaleId`, `TankRoyaleUpgradeKey`, `TankRoyaleProgress`, `TankRoyaleSettings`; extend `ProfileData` (`tankRoyale`) and `AppStorageState` (`tankRoyaleSettings`).
- `src/core/storage.ts` — Bump `CURRENT_VERSION` (`13 → 14`), add default factory/sanitizer, backward-compatible migration from v1–v13, and store actions (`recordTankRoyaleMatch`, `recordTankRoyaleExpedition`, `buyTankRoyaleTank`, `selectTankRoyaleTank`, `setTankRoyaleSkin`, `upgradeTankRoyaleGlobal`, `upgradeTankRoyaleSpecial`, `setTankRoyaleSettings`, `unlockAllTankRoyale`).
- `src/core/storage.test.ts` — Add Vitest coverage for v13 → v14 migration, point bank & purchase validation, global & per-tank upgrades, campaign/expedition bests, and Parent Gate unlock-all.
- `src/core/audio.ts` — Add procedural Web Audio artillery SFX helpers (`playCannonFire(style)`, `playExplosion(scale)`, `playTankHit(isDirect)`, `playLaserZap()`, `playFrostShatter()`, `playBounceBoing()`, `playCrateLand()`, `playTankMoveTick()`, `playShieldUp()`, `playComboChime(streak)`).
- `src/ui/icons.ts` — Add `renderTankRoyaleCardArtSvg()` (vibrant cartoon tank on green hill firing a glowing star shell with comic explosion & trophy crown).
- `src/core/registry.ts` — Append `tankRoyaleGame` to `MINI_GAMES`.
- `src/ui/ParentGateModal.ts` & `src/main.ts` — Wire Tank Royale Parent Gate controls (`Easy Aim` toggle, `Tank Royale BGM` toggle, `Unlock All Chapters & Tanks` button).
- `src/styles/main.css` — Add responsive `.tr-*` styles for Home/Mode selector, Chapter Map, Garage/Upgrades modal, Battle HUD (both iPad Landscape & iPhone Portrait), Weapon Dock, Power-Up Draft overlay, and Victory/Defeat summary modal.

### New Game Module (`src/games/tank-royale/`)
1. `types.ts` — Tank chassis, skin palettes, weapon specs, projectile & hazard entities, supply crates, biome/chapter definitions, stage configs, expedition draft cards, camera & runtime battle state, engine event stream.
2. `catalog.ts` — **6 Tank Chassis**, **12 Paint Skins** + randomizer helper, **15 Weapons** (3 shared + 12 specials), **4 Global Upgrades** & **Per-Tank Special Upgrade** pricing/stat curves, **Expedition Power-Up Cards**.
3. `chapters.ts` — **5 Chapter Biomes** (palettes, sky/parallax layers, terrain profiles, wind bounds, physics modifiers like sand crater scale / ice friction / lava height / moon gravity) and **20 Handcrafted Stages** (`5 × 4` with clear duel → rumble → boss escalation).
4. `terrain.ts` — Pure TypeScript **1D Heightmap + Crater Carve Engine** (procedural hill synthesis from seeded RNG, fast height/slope/normal queries, circular crater carving with biome crater multiplier, lava pit mask, smooth settling & slope climb checks).
5. `ai.ts` — Pure TypeScript **Smart-Fair FFA AI** (aggro/retaliation scoring, nearest/low-HP prioritization, skip-turn aggro reduction, ballistic angle/power solver with wind estimation & chapter-scaled inaccuracy jitter, weapon selection & crate seeking).
6. `engine.ts` — Pure TypeScript **Battle Simulation & Turn State Machine** (no DOM imports): turn cycling (`player_aim` → `firing` → `projectiles_active` → `resolving` → `ai_thinking` → `victory`/`defeat`), drag-to-aim math, trajectory preview sampling, fuel movement & slope climbing, all 15 weapon behaviors (including tap-mid-air cluster split, bouncer, roller, laser raycast, frost freeze, napalm zones, mines, sky strike), wind acceleration, 50% self-damage, pit/lava KO, supply crates, hit/streak/win-bonus scoring, Expedition wave transition & 2P Pass-and-Play turn handoff.
7. `engine.test.ts` — Comprehensive Vitest suite covering terrain generation & crater carving, wind & moon-gravity ballistics, mid-air split + auto fallback, laser wind immunity, self-damage 50%, pit/lava KO, Smart-Fair FFA targeting, Skip Turn bonus & aggro drop, hit + combo streak + varied win bonus scoring (including hit points kept on defeat), and all 20 stage configs.
8. `renderer.ts` — Stylized Cartoon **Canvas 2D Renderer**: layered parallax biome skies, drifting wind particles, textured destructible terrain with top crust/strata & bubbling lava, 6 distinct tank chassis silhouettes with rotating turrets & recoil, 12 paint patterns, expressive HP bars + trailing damage bars + shield/freeze overlays + low-HP smoke, trajectory dots & Last-Shot ghost marker, dramatic cartoon explosions, shockwaves, parachute eject KO animations, flying damage/coin popups, and Smart Auto-Camera + Overview rendering.
9. `music.ts` — Procedural Web Audio upbeat tactical/adventure BGM loop subtly tinted per biome (respects global audio + Parent Gate `bgmEnabled` toggle).
10. `GarageModal.ts` — Visual Garage & Armory modal: buy/select from 6 tanks, pick from 12 paint skins + **🎲 Randomize**, upgrade 4 global garage components (Lv 1–5) + selected tank's special weapons (Lv 1–5), live stat bars & coin balance.
11. `TankMenuView.ts` — Hub screen inside Tank Royale: top Point Bank + Garage button (with affordable badge), **4 Mode Tabs/Cards** (*Chapters*, *Expedition*, *Quick Rumble*, *2P Battle*), 5-Chapter × 4-Stage map with star counts, Quick Rumble config sheet (Chapter, 2–8 tanks, FFA / All-vs-Me), and Expedition best-wave banner.
12. `TankBattleView.ts` — Active battle controller: full-viewport responsive Canvas, pointer drag-to-aim & sky-pan gestures, tap-mid-air trigger, Move Left/Right hold controls + Fuel bar, Wind compass, Weapon Dock with cooldown badges, **Fire / Skip / `🗺️` Overview / `⏩` Fast-Forward** buttons, keyboard shortcuts (Desktop), Expedition 3-Card Power-Up Draft modal, and animated Victory/Defeat Point Breakdown modal.
13. `index.ts` — Exports `tankRoyaleGame: MiniGameDefinition`.

---

## 3. Core Technical Spec

### A. Storage Contract (`src/core/types.ts` & `src/core/storage.ts`)

```ts
export type TankRoyaleId = 'scout' | 'frosty' | 'blazer' | 'boing' | 'volt' | 'nova';

export type TankRoyaleUpgradeKey = 'cannon' | 'armor' | 'engine' | 'radar';

export interface TankRoyaleProgress {
  /** Highest unlocked campaign stage (1..20). Starts at 1. */
  highestUnlockedStage: number;
  /** Stage ID (1..20) -> best stars (1..3); 60 ★ total on Hub card */
  starsByStage: Record<number, number>;
  /** Spendable points earned from hits & wins */
  pointBank: number;
  /** Lifetime total points earned */
  totalPointsEarned: number;
  /** Unlocked tank chassis IDs (default ['scout']) */
  unlockedTankIds: TankRoyaleId[];
  /** Currently equipped tank chassis (default 'scout') */
  selectedTankId: TankRoyaleId;
  /** Selected paint skin ID per tank (or global selectedSkinId, default 'cobalt') */
  selectedSkinId: string;
  /** Global garage upgrades (each 1..5, default 1) */
  globalUpgrades: Record<TankRoyaleUpgradeKey, number>;
  /** Per-tank special weapon upgrade level (1..5, default 1) */
  specialLevelByTank: Record<TankRoyaleId, number>;
  /** Best wave reached in Expedition (Long-Run) mode */
  bestExpeditionWave: number;
  /** Total enemy tanks eliminated across all modes */
  totalKOs: number;
}

export interface TankRoyaleSettings {
  /** Extended trajectory preview for younger kids. Default false. */
  easyAim: boolean;
  /** Procedural adventure battle music. Default true. */
  bgmEnabled: boolean;
}
```

- `CURRENT_VERSION`: bump `13 → 14`.
- Sanitizer preserves all existing v1–v13 profile data cleanly and initializes `tankRoyale` & `tankRoyaleSettings` for every profile (`dino`, `bunny`, `fox`).

---

### B. Destructible Terrain & Biome Physics (`terrain.ts` & `chapters.ts`)

- **Heightmap Resolution**: Sampled every `4` world units across arena width:
  - Small stages (`2–3` tanks): `worldWidth = 1280`, `worldHeight = 720`.
  - Large stages (`4–8` tanks): `worldWidth = 2200–2600`, `worldHeight = 760`.
- **Crater Carving**: When an explosion hits `(cx, cy)` with radius `r`, for each terrain sample `x` within `[cx - r, cx + r]`, compute circular depression `dy = sqrt(r^2 - (x - cx)^2)` and push `height[i]` down (i.e. increase `y` in screen coordinates) by `dy * biome.craterScale`, clamped to pit floor `worldHeight + 40`.
- **Tank Grounding & Slope**: Every tick, grounded tanks follow `sampleHeight(x)` and smooth tilt angle `atan2(h(x+14) - h(x-14), 28)`. If terrain drops beneath a tank (crater carved under it), tank falls with gravity (`vy += gravity * dt`) and takes minor landing bounce; if `y >= pitKillY` (or enters Volcano `lavaY`), tank triggers **instant KO** with comic parachute eject!
- **5 Chapters × 4 Stages (`20` Stages)**:

| Ch | Biome | Gravity | Wind Range | Terrain Gimmick | Stage Progression (Tanks & Format) |
| --- | --- | --- | --- | --- | --- |
| **1** | **Green Valley** | `1.00×` | `0` (Calm) | Rolling grassy hills, classic craters (`1.0×`) | S1: `1v1` Duel → S2: `1v2` Duel → S3: `4` Tanks FFA → S4: **5 Tanks Valley Rumble** |
| **2** | **Desert Canyon** | `1.00×` | `-18..+18` | Soft sand (`1.28×` wider craters), dunes & canyons | S5: `1v2` Wind Intro → S6: `5` Tanks FFA → S7: `6` Tanks FFA → S8: **6 Tanks Canyon King** |
| **3** | **Frosty Peaks** | `1.00×` | `-24..+24` | Icy slopes (gentle slide on knockback/steep hills) | S9: `1v2` Ice Duel → S10: `6` Tanks FFA → S11: `7` Tanks FFA → S12: **7 Tanks Glacier Clash** |
| **4** | **Volcano Ridge** | `1.00×` | `-28..+28` | Sharp ridges + **Lava Pits** at valley floor (instant KO!) | S13: `1v3` Ridge Battle → S14: `6` Tanks FFA → S15: `7` Tanks FFA → S16: **8 Tanks Lava Royale** |
| **5** | **Neon Moon** | `0.62×` | `-22..+22` | **Low Gravity** (huge high arcs!) + glowing craters | S17: `5` Tanks Moon FFA → S18: `7` Tanks FFA → S19: `8` Tanks FFA → S20: **8 Tanks Grand Finale (Boss Nova)** |

- **Aim Guide Length Scaling**: Preview arc duration scales by chapter (`Ch1: 1.05s → Ch2: 0.85s → Ch3: 0.72s → Ch4: 0.62s → Ch5: 0.55s`) plus `+0.08s` per Radar upgrade level, or fixed generous `1.25s` when Parent Gate **Easy Aim** is ON.

---

### C. Weapons (15 Total) & Tap-Mid-Air Mechanics (`catalog.ts` & `engine.ts`)

#### 3 Shared Base Weapons (Unlimited, always available)
1. **`shell` (Standard Shell)**: Reliable parabolic shot, solid direct-hit bonus, medium crater (`r = 34`).
2. **`triple` (Triple Volley)**: Fires 3 fanned mini-shells (`-5°, 0°, +5°`) — great for wide coverage or hitting hills.
3. **`bouncer` (Bouncer Ball)**: Bounces twice on terrain before detonating — great for lobbing into craters or over walls.

#### 6 Tank Chassis × 2 Unique Special Weapons (Cooldown 2–3 turns)

| Tank | Unlock Cost | Base HP / Fuel | Special 1 (CD 2) | Special 2 (CD 3) |
| --- | --- | --- | --- | --- |
| **Scout** | `0` (Free) | `120 / 100` | **Cluster Bomb** *(Tap mid-air or auto-split at apex into 5 mini-bombs)* | **Ground Roller** *(Rolls downhill hugging terrain, **wind-immune**)* |
| **Frosty** | `280` pts | `135 / 95` | **Frost Nova** *(Freezes enemies in blast: 0 fuel + extra brittle hit next turn)* | **Icicle Rain** *(Marker shell calls 5 falling icicles from above)* |
| **Blazer** | `520` pts | `130 / 100` | **Rocket Barrage** *(Rapid burst of 5 fast micro-rockets along aim line)* | **Lava Napalm** *(Leaves glowing cartoon fire pool for 2 turns dealing DoT)* |
| **Boing** | `800` pts | `125 / 135` | **Super Bouncer** *(Bounces 4×, blast radius grows bigger each bounce)* | **Hopping Mines** *(Tosses 3 bouncy mines that detonate when tanks move/land nearby)* |
| **Volt** | `1150` pts | `135 / 110` | **Plasma Laser** *(Instant straight beam, **100% wind-immune**, pierces thin hill crests)* | **Shock Pulse** *(Electric blast with huge knockback — blasts rivals into pits/lava!)* |
| **Nova** | `1600` pts | `160 / 105` | **Sky Strike** *(Target flare calls 6 precision sky rockets from above)* | **Mega Nova** *(Massive star burst, giant crater `r = 78`, huge multi-hit potential)* |

#### 12 Paint Skins + Randomizer (`catalog.ts`)
- `cobalt`, `crimson`, `emerald`, `sunburst`, `amethyst`, `tangerine`, `arctic`, `mint-neon`, `coral-pink`, `obsidian-gold`, `cyber-cyan`, `forest-camo` — all free to swap or **🎲 Randomize** anytime in the Garage.
- Enemy AI tanks in 4–8 tank battles pick chassis tiers appropriate to the chapter and assign distinct randomized skins (never matching the player's equipped skin).

---

### D. Upgrades, Scoring & Economy Balance

#### Global Garage Upgrades (Lv 1 → Lv 5, applied to all tanks)
- **Cannon** (`+12%` base weapon damage per level): Costs `120 / 260 / 460 / 720`
- **Armor** (`+22` Max HP per level): Costs `100 / 230 / 420 / 680`
- **Engine** (`+20` Max Fuel & steeper slope climb per level): Costs `90 / 200 / 360 / 580`
- **Radar** (`+0.08s` Aim Guide & `+6%` blast splash radius per level): Costs `110 / 240 / 430 / 660`

#### Per-Tank Special Weapon Upgrade (Lv 1 → Lv 5)
- Boosts both of that tank's Special Weapons (`+15%` damage/effect per level): Costs `140 / 300 / 520 / 820`.

#### Scoring Formula (Hit + Streak + Varied Win Bonus)
- **Per-Hit Points (earned live during battle & KEPT even on defeat)**:
  - Standard Splash Hit: `+10` pts
  - **Direct Hit** (center within tank hitbox): `+18` pts
  - **Multi-Hit Bonus** (single shot hits 2+ enemy tanks): `+15 × extraTargets` pts
  - **Elimination / KO Bonus**: `+30` pts (or `+45` pts for Pit/Lava Ring-Out!)
  - **Combo Streak Multiplier**: Consecutive player turns that land ≥1 enemy hit multiply hit points by `×1.0` (1st) → `×1.5` (2nd) → `×2.0` (3rd) → `×2.5` (4th) → `×3.0` (5+ streak!). Miss resets streak to `0`.
  - **Supply Crate Points**: Collecting a golden crate awards `+35` pts immediately.
- **Varied Win Bonus (awarded on Victory)**:
  - **Chapter Base Bonus**: `Ch1: +60`, `Ch2: +95`, `Ch3: +135`, `Ch4: +180`, `Ch5: +240`
  - **Rumble Crowd Bonus**: `+18 × initialEnemyCount` (so winning an 8-tank chaos battle pays noticeably more than 1v1!)
  - **Star / HP Bonus**: `3★ (≥65% HP): +60`, `2★ (≥30% HP): +30`, `1★ (<30% HP): +10`
  - **Sharpshooter Bonus**: `+40` if hit accuracy `≥ 70%`
- **Pacing Sanity Check**: Chapter 1 Stage 1 yields ~`110–150` pts (enough for first Engine/Armor upgrade after 1 match!), and buying **Frosty** (`280` pts) takes ~2–3 fun matches; **Nova** (`1600` pts) becomes attainable naturally around Chapter 4–5 or Expedition runs.

---

### E. Turn Loop, Skip Mechanics & Smart-Fair FFA AI (`engine.ts` & `ai.ts`)

1. **Turn Order**: Circular queue of alive tanks (Player always goes first on Round 1).
2. **Player Turn (`player_aim`)**:
   - Drag anywhere on canvas (outside top HUD/bottom dock) to aim turret angle & power (`10%..100%`), with real-time `Angle° · Power%` pill + trajectory preview + Last-Shot ghost dot.
   - Hold `◀` / `▶` buttons (or `A`/`D` / Arrow keys) to drive left/right while Fuel > 0.
   - Tap any weapon in bottom dock to switch (shows cooldown number if recharging).
   - Tap **🔥 FIRE** (or release quick-fire button / press `Space`) to launch.
   - Tap **🛡️ SKIP** (optional): Player skips firing → receives **Guard Shield** (`-25%` incoming damage until next turn) + **`+8%` Field Repair** + lowers player's AI aggro weight by `45%` for this round so AI tanks focus on battling each other!
3. **Mid-Air Phase (`projectiles_active`)**:
   - Camera smoothly tracks lead projectile (`lerp` with look-ahead).
   - If active weapon supports mid-air split (`cluster`), tapping anywhere on canvas splits it immediately with a snappy *pop!* (if player doesn't tap, splits automatically at apex/near impact).
4. **AI Turn (`ai_thinking` → `firing`)**:
   - **Smart-Fair Target Scoring**: For each alive rival `T`, score = `distanceWeight + lowHpWeight + retaliationWeight (if T hit me last) - skipPenalty (if T skipped)`. In Duel stages (`mode = 'duel'`), AI targets Player. In FFA (`mode = 'ffa'`), AI freely fights all other tanks!
   - **Fast Snappy Pacing**: AI decides & rotates turret in `0.45s` (or `0.22s` when `⏩ 2×` Fast-Forward is toggled ON), moves briefly only if blocked or chasing a nearby crate, fires immediately, and settles in `0.35s` after explosion. Watching 6–7 AI tanks takes ~8–10 seconds normally or ~4–5 seconds in `⏩ 2×`.
5. **Expedition (Long-Run) Flow**:
   - Wave 1 starts in Green Valley (`3` tanks FFA), escalating every wave (`4 → 5 → 6 → 7 → 8` tanks, rotating through all 5 chapters every 2 waves).
   - Remaining HP carries over; winning a wave opens a **3-Card Power-Up Draft** (e.g., *Field Repair +40% HP*, *Overclock +15% Damage*, *Bonus Coin Magnet +30% Points*, *Instant Cooldown Reset*, *Reinforced Armor +25 Max HP*).
   - Defeat saves `bestExpeditionWave` and awards all accumulated points + wave milestone bonus.

---

### F. Camera & Responsive Layout (iPad Landscape & iPhone Portrait)

- **World-to-Screen Projection**: `renderer.ts` maintains a virtual camera `{ x, y, zoom }` clamped cleanly to world bounds.
  - On small maps (`worldWidth = 1280`), `zoom` fits full map horizontally on both iPad & iPhone.
  - On wide maps (`worldWidth = 2200–2600`), default battle zoom shows ~`1150` world units horizontally so tanks remain crisp and readable; **Overview (`🗺️`)** smoothly zooms out to show the entire battlefield + all 8 tank positions & HP bars.
  - During `player_aim`, dragging in the upper sky pans the camera horizontally to scout distant enemies (or tapping a tank indicator edge-arrow jumps camera there), then snaps back smoothly when dragging near the player's tank to aim.

---

## 4. Implementation Sequence

1. **Core State, Migration & Audio**:
   - Update `src/core/types.ts` (`TankRoyaleProgress`, `TankRoyaleSettings`, extend `ProfileData` & `AppStorageState`).
   - Update `src/core/storage.ts` (bump `CURRENT_VERSION` `13 → 14`, migration/sanitizers, all Tank Royale store methods) & `src/core/storage.test.ts`.
   - Update `src/core/audio.ts` (add procedural artillery SFX helpers).
2. **Data Catalogs & Terrain/AI Modules**:
   - Create `src/games/tank-royale/types.ts`, `catalog.ts`, `chapters.ts`, `terrain.ts`, `ai.ts`.
3. **Pure Simulation Engine & Unit Tests**:
   - Create `src/games/tank-royale/engine.ts` and `src/games/tank-royale/engine.test.ts`.
   - Run `pnpm test` to verify terrain, wind, gravity, all 15 weapons, FFA AI, Skip Turn, and scoring math.
4. **Canvas 2D Renderer & Procedural Music**:
   - Create `src/games/tank-royale/renderer.ts` (5 biomes, destructible terrain, 6 chassis × 12 skins, HP bars, effects, explosions, parachute eject KO, Smart Auto-Camera + Overview) and `src/games/tank-royale/music.ts`.
5. **Views, Garage & Entry**:
   - Create `GarageModal.ts`, `TankMenuView.ts`, `TankBattleView.ts`, and `index.ts`.
6. **Hub, Parent Gate & Responsive CSS**:
   - Update `src/ui/icons.ts` (`renderTankRoyaleCardArtSvg`), `src/core/registry.ts`, `src/ui/ParentGateModal.ts`, `src/main.ts`, `src/styles/main.css`, and `README.md`.
7. **Verification**:
   - Run `pnpm test` — all existing + new Vitest suites pass.
   - Run `pnpm build` — `tsc --noEmit && vite build` clean with zero errors.
   - Launch dev server and playtest **Tank Royale** across iPad Landscape & iPhone Portrait viewports: Chapter 1 Duel, 8-tank FFA Rumble (Skip Turn + `⏩` + Overview + Wind), Garage purchase/upgrade/randomize skin, Expedition draft, 2P Pass-and-Play, and Parent Gate toggles.
