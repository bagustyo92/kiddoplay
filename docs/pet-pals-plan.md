# Pet Pals (Game #11) & Star Pop Overhaul — Implementation Plan

This plan covers two deliverables in the same PR for **KiddoPlay** (100% offline, ad-free, non-reader friendly PWA for iPad & iPhone):

1. **New Mini-Game #11: `Pet Pals`** (`src/games/pet-pals/`) — A cozy, tactile **Pet Care Studio** combining pet grooming/bath, healthy bento lunchbox building, dental/gentle care, and play/nap/dress-up with a distinctive handcrafted **Warm Storybook Paper-Craft** visual identity.
2. **Game #2 Balance & Gameplay Overhaul: `Star Pop`** (`src/games/star-pop/`) — Fixes frustrating upgrade scarcity, monotonous early firing, and harsh enemy/boss balance by introducing generous auto-leveling weapon capsules up to **Lv 5 SUPER**, zero weapon downgrade on hit, an automatic **Star Fever Overdrive** mode, kid-friendly enemy/boss rebalance, and a faster Hangar unlock curve.

---

## Part 1 — Mini-Game #11: Pet Pals

### 1.1 Locked Design Decisions

| Area | Decision |
| --- | --- |
| **Title & ID** | `Pet Pals` (`id: 'pet-pals'`), registered as Mini-Game #11 in `src/core/registry.ts` (automatically triggers the Hub New Game announcement banner per profile) |
| **Audience & Feel** | Ramah anak & non-reader friendly (no strict age gates, zero game over, zero failure states, dual input supporting both tactile finger scrub/drag and 1-tap fallback) |
| **Core Loop (Hybrid)** | Each pet shows expressive visual **Need Thought Bubbles** (Muddy/Bath, Hungry/Bento, Sticky Teeth/Care, Play/Sleep) to guide kids toward a Care Celebration + **3-Tap Surprise Gift Box**, while allowing free switching between all 4 stations & unlocked pets anytime |
| **Educational Pillars** | **Life Skills & Empathy** (bathing with soap & rinse, drying fur, brushing teeth, balanced healthy meals, reading pet feelings) + **Natural Sequencing & Light Counting** (1–3 item bento requests, cause-and-effect hygiene steps, sweet treat → sticky teeth → brush teeth link without scolding) |
| **Art Direction** | **Warm Storybook Paper-Craft** (handcrafted procedural Canvas 2D — warm cocoa-ink outlines `#4A3528`, soft watercolor/pastel shading, subtle paper warmth, chubby expressive silhouettes, eye gaze tracking, ear/tail spring wobble, dynamic wet vs. puffy-fluffy fur, zero generic AI/clone look) |
| **6 Handcrafted Pets** | 🐱 **Mochi** (Cat, unlocked at start), 🐶 **Bobo** (Dog, unlocked at start), 🐰 **Lulu** (Bunny, 3 ⭐), 🐹 **Pipi** (Hamster, 6 ⭐), 🐼 **Koko** (Panda, 10 ⭐), 🦆 **Dodo** (Duckling, 15 ⭐) — each with unique silhouettes, synthesized voice, favorite foods, and playful reactions |
| **4 Deep Tactile Stations** | 1) **🛁 Bath & Fluff**, 2) **🍱 Healthy Bento Kitchen**, 3) **🪥 Sparkle Smile & Care**, 4) **🎾 Play, Nap & Dress-Up** |
| **Audio & Labels** | **100% Procedural Web Audio SFX** (cute synthesized animal voices, squish/splash/bubble-pop/crunch/sparkle SFX, gentle adaptive room BGM — zero robotic TTS). **Icon-Only by default**, with optional short word labels (`Icon-Only / ID / EN`) configurable in Parent Gate |
| **Meta-Progression** | Up to **3 ⭐ per pet (18 ⭐ total)** on Hub card, **3-Tap Surprise Gift Box** unlocking **16 Dress-Up Accessories** (hats, bows/glasses, scarves) + room toys, and an in-game **Polaroid Photo Album** (Canvas snapshot saved locally per profile, max 18 photos, zero real camera access) |
| **Parent Gate** | Label Language (`Icon-Only / ID / EN`), Pet Pals Music toggle, Quick Unlock All 6 Pets & 16 Accessories |

---

### 1.2 Detailed Station Mechanics & Educational Hooks

1. **🛁 Bath & Fluff (`bath`)**
   - **Natural Sequencing**:
     1. Pull/tap off stuck **leaves & twigs** + wipe mud splotches.
     2. Spray with **Shower** → splashes water droplets and shifts fur into a cute slicked-down *wet* look.
     3. Scrub with **Soap Sponge** → builds layered glossy foam bubbles directly where the child rubs; floating bubbles can be popped with a tap; rubbing bubbles near the pet's nose triggers a funny cute *achoo!* sneeze.
     4. Rinse foam away with **Shower**.
     5. Rub with **Soft Towel** & blow with **Hairdryer** → fur puffs up into extra-fluffy *poof!* volume with floating sparkles.
     6. Optional finishing swipe with **Brush** for extra happy hearts.
   - **Forgiving UX**: Tools glow gently in sequence (and idle visual hand cue appears after ~4s), but using any tool gives friendly tactile feedback (never harsh buzzer errors).

2. **🍱 Healthy Bento Kitchen (`bento`)**
   - **4-Compartment Bento Box**: *Main/Carbs*, *Protein*, *Veggies & Fruit*, and *Drink* — plus playful **Sweet Treats** (donut/candy) on the pantry tray.
   - **Counting & Nutrition Request**: The pet's thought bubble gently requests 1–3 healthy items (e.g., `2 × 🍓` + `1 × 🐟` + `🥦`), teaching small-number counting, food variety, and color recognition.
   - **Dual Input**: Drag items into bento slots OR tap an item to hop cleanly into an open slot.
   - **Feeding & Cause-and-Effect**: Once packed (3+ slots or request complete), tap/drag bento bites to the pet's mouth for chubby *nyam-nyam* chewing, crumb bursts, and happy bouncing. If the child included a sweet treat, the pet enjoys it happily, then pops up a cute *"sticky teeth!"* thought bubble pointing toward the **Sparkle Smile** station!

3. **🪥 Sparkle Smile & Gentle Care (`care`)**
   - **Zoomed-in Face Care View**:
     - **Toothbrush**: Scrub goofy cartoon sugar-bugs/plaque spots with minty foam until teeth sparkle *cling!*.
     - **Soft Cloth**: Gently wipe cheek crumbs or sleepy eye smudges.
     - **Star Band-Aid**: Place a pastel star plaster over a tiny cheek/paw scratch so it heals with floating hearts.
     - **Cozy Stethoscope**: Hold/tap on chest to trigger a playful rhythmic *lub-dub* musical heartbeat & happy giggle.

4. **🎾 Play, Nap & Dress-Up (`play`)**
   - **Interactive Toys**: Toss a bouncy plush ball or blow rainbow soap bubbles — the pet tracks, hops, and boops them with squash-and-stretch physics.
   - **Bedtime Routine**: Tap the cozy lamp to dim the room into starry twilight, then gently pet/stroke the animal's head/back to tuck them in with soft purring/snoring *zzz* and lullaby chimes.
   - **Dress-Up Wardrobe (🎀)**: Equip any unlocked Hat, Glasses/Bow, or Scarf live onto the pet (persisted per pet).
   - **Polaroid Camera (📸)**: Captures a charming framed Canvas snapshot of the pet in its current room & outfit, flashes gently, and saves it into the profile's **Polaroid Album** modal (view, tap to bounce/sparkle, or delete old snaps).

---

### 1.3 File Architecture — `Pet Pals`

#### Core Integrations
- `src/core/types.ts` — Add `PetId`, `PetStationId`, `PetLabelLang`, `PetPhotoEntry`, `PetEquippedAccessories`, `PetPalsProgress`, `PetPalsSettings`; extend `ProfileData` (`petPals`) and `AppStorageState` (`petPalsSettings`).
- `src/core/storage.ts` — Bump `CURRENT_VERSION` (`11 → 12`), add default factory/sanitizer, backward-compatible migration from v1–v11, and Pet Pals store actions (`selectPet`, `recordPetCareCompletion`, `claimPetGiftReward`, `equipPetAccessory`, `savePetPhoto`, `deletePetPhoto`, `setPetPalsSettings`, `unlockAllPetPals`).
- `src/core/storage.test.ts` — Add tests covering v11 → v12 migration, pet/accessory/star persistence, Polaroid album bounding, and Parent Gate unlock-all.
- `src/core/audio.ts` — Add procedural SFX helpers (`playPetVoice(petId, mood)`, `playBubblePop()`, `playWaterSplash()`, `playSoapSquish()`, `playCrunchyMunch()`, `playBrushScrub()`, `playCameraShutter()`, `playHeartbeat()`).
- `src/ui/icons.ts` — Add `renderPetPalsCardArtSvg()` (Warm Storybook Paper-Craft illustration of Mochi & Bobo with bubbles & bento star).
- `src/core/registry.ts` — Append `petPalsGame` to `MINI_GAMES`.
- `src/ui/ParentGateModal.ts` & `src/main.ts` — Wire Pet Pals Parent Gate settings (Label Language, Music toggle, Quick Unlock All Pets & Accessories).
- `src/styles/main.css` — Add responsive `.pp-*` styles tailored for iPad Landscape & iPhone Portrait (touch-safe, zero-scroll, big hit targets).

#### New Game Module (`src/games/pet-pals/`)
1. `types.ts` — Pet specs, station/tool enums, bath dirt/foam/droplet entities, bento slot & request state, dental bug/ouchie state, play toy/nap state, accessory catalog types, engine events & runtime state.
2. `catalog.ts` — 6 handcrafted pets, 14 foods (Carbs, Protein, Veggies/Fruit, Drink, Sweet Treat) with `ID / EN` short labels, 16 dress-up accessories (hats, bows/glasses, scarves), and tool labels.
3. `engine.ts` — Pure TypeScript simulation & state machine (no DOM): handles all 4 stations, scrub/tap progress, wet→foam→rinse→fluffy transitions, bento request generator & sweet-treat sticky-teeth cause-and-effect, care tools, play ball/bubble & nap soothing physics, pet need cycles, star/gift reward logic.
4. `engine.test.ts` — Vitest suite verifying all 6 pets, full bath progression (dirt → wet → foam → rinse → fluffy), bento packing/counting/feeding + sticky-teeth trigger, care cleaning/healing, play/nap happiness, and gift unlock cadence.
5. `renderer.ts` — Handcrafted **Warm Storybook Paper-Craft** Canvas 2D renderer: cozy rooms per station, expressive chubby pets with cocoa-ink outlines, gaze tracking, wet/fluffy fur, animated facial moods, equipped accessories, real-time particles (foam, droplets, crumbs, sparkles, zzz, hearts), and Polaroid snapshot generator.
6. `music.ts` — Gentle procedural Web Audio cozy BGM controller adapting softly per room (`bath`, `bento`, `care`, `play` / lullaby dim mode) while respecting global audio & Parent Gate settings.
7. `PetPalsStudioView.ts` — Main studio view combining the interactive Canvas stage, top Pet Switcher strip (with unlock thresholds & stars), bottom Station tabs + Context Tool/Bento tray, Dress-Up drawer, 3-Tap Surprise Gift Box modal, Celebration overlay (confetti + tappable balloons), and Polaroid Album modal.
8. `index.ts` — Exports `petPalsGame: MiniGameDefinition`.

---

## Part 2 — Star Pop Balance & Gameplay Overhaul

### 2.1 Root Causes Found in Code Audit
- **Upgrades stuck at Lv 1**: In `src/games/star-pop/engine.ts:2048`, collecting a weapon capsule of a *different* weapon type switched weapons without incrementing `weaponLevel`, while `levels.ts` dropped two different types across Waves 2 & 5 and zero power-ups on Wave 1.
- **Harsh drop rates & downgrade penalty**: Random enemy drop chance was `2.5%` with a `14s` cooldown (`engine.ts:1818`), and getting hit (`boing`) reduced `weaponLevel` by 1 (`engine.ts:1777`).
- **Monotonous & underpowered shots**: Lv 1–2 fired thin ~3.8 DPS peas while per-bullet damage got heavily nerfed as levels climbed (`1.0 → 0.72 → 0.58 → 0.43`), with no burst/overdrive payoff.
- **Unbalanced enemy & boss HP**: Wave 1 spawned 12 shooting enemies at `hp: 4` (elites `2.6×` = 10+ HP), creating sluggish fights and excessive bullet pressure in early worlds.
- **Slow Hangar unlock pacing**: Ships unlocked all the way up to `42 ⭐`.

### 2.2 Planned Changes (`src/games/star-pop/`)
1. **`types.ts`**:
   - Add `feverCharge` (`0..100`), `feverTimer` (`number`), and `isFeverShot?: boolean` / missile styling on `PlayerBullet`, plus `'fever_start'` engine event.
2. **`engine.ts`**:
   - **Universal Weapon Level-Up (Lv 1 → Lv 5 SUPER)**: Picking up **any** weapon capsule (same or different type) always increments `weaponLevel` by `+1` up to `5` (and switches type if different). If already Lv 5, grants bonus score + `+35` Fever Charge + mini star burst.
   - **Lv 5 SUPER Patterns & Punchy DPS Scaling**:
     - Rebalance damage & cooldown tables across Lv 1–5 for all 4 weapons (*Spread Stars*, *Bubble Wave*, *Rainbow Laser*, *Homing Hearts*) so every upgrade feels distinctly wider, faster, and stronger (no harsh per-bullet nerf).
     - Add spectacular **Lv 5 SUPER** patterns (7-way star fan, 5 giant splash bubbles, 5-lane prismatic laser barrage, 5+2 homing heart volley).
   - **Zero Weapon Downgrade on Hit**: Remove `p.weaponLevel = Math.max(1, p.weaponLevel - 1)` from `triggerPlayerHit()`.
   - **Automatic Star Fever Overdrive**:
     - Popping enemies (`+6`), bonus piñatas/captains (`+14`), stars (`+2`), and grazing (`+5`) fill `feverCharge` to `100`.
     - Automatically activates **Star Fever** for `6.5s`: `+35%` fire rate, automatic **twin homing mini-missiles / side star beams**, enhanced pickup magnet, and celebratory rainbow aura!
   - **More Generous Drops & Magnet**:
     - Random enemy drop chance: `2.5% / 14s` → `11% / 6.5s` (60% weapon capsule, 40% utility).
     - Boss helper drop interval: `13.5s` → `9.5s`, prioritizing weapon upgrades when `weaponLevel < 4`.
     - Baseline pickup magnet radius increased by ~30%.
3. **`levels.ts`**:
   - Add a **guaranteed Weapon Capsule on Wave 1** of every stage so players power up right away.
   - Reduce enemy `baseHp` (~25–30% lower, e.g., World 1 `4 → 3`), soften elite HP multipliers (`2.6 → 2.0`, `1.5 → 1.3`), reduce Mini-Boss & Giant Boss `maxHp` by ~25–30%, and calm World 1–2 bullet speed & fire frequency so early waves feel snappy and rewarding.
4. **`hangar.ts`**:
   - Compress 10-ship unlock ladder from `0..42 ⭐` → `0..28 ⭐` (`0, 2, 5, 8, 11, 14, 17, 20, 24, 28`) and shot-style starting unlocks from `0..6 ⭐` → `0..3 ⭐` (`0, 1, 2, 3`) while keeping all 4 weapon capsules active inside stages from Stage 1.
5. **`renderer.ts` & `StarPopPlayView.ts`**:
   - Render glowing **Lv 5 SUPER** weapon shots, **Star Fever Overdrive** rainbow ship aura + twin side boosters, and a clean visual **Fever Bar** + Lv `1..5` badge on the HUD (zero text clutter).
   - Play celebratory Fever chime SFX on `'fever_start'`.
6. **`engine.test.ts`**:
   - Update & expand tests covering universal weapon level-up (including cross-weapon switch), Lv 5 SUPER firing, zero weapon downgrade on hit, Wave 1 weapon drop, Star Fever Overdrive activation, rebalanced enemy/boss HP, and updated Hangar unlock thresholds.

---

## Part 3 — Verification Plan

1. **Automated Tests (`pnpm test`)**:
   - All existing Vitest suites pass.
   - Updated `src/games/star-pop/engine.test.ts` passes (verifying rebalance, Lv 5, Fever Overdrive, generous drops).
   - New `src/games/pet-pals/engine.test.ts` passes (verifying all 6 pets, 4 stations, bento counting & sweet-treat hygiene link, gifts & progression).
   - Updated `src/core/storage.test.ts` passes (verifying v11 → v12 migration, Pet Pals persistence & Parent Gate helpers).
2. **Type-Check & Production Build (`pnpm build`)**:
   - `tsc --noEmit && vite build` compiles cleanly with zero TypeScript or bundler errors.
3. **Interactive Verification**:
   - Smoke-test **Pet Pals** across all 4 stations (Bath scrub/foam/hairdryer, Bento packing & feeding, Sparkle Smile brushing, Play/Nap/Dress-Up/Polaroid Album), Celebration + 3-Tap Gift Box, and Parent Gate toggles.
   - Smoke-test **Star Pop** Stage 1 & Boss fight to verify rapid Lv 1 → Lv 5 progression, Star Fever Overdrive visuals/SFX, crisp enemy pops, and updated Hangar unlocks.
