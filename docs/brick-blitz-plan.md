# Brick Blitz (Game #14): Implementation & Multi-Agent Plan

A high-energy, 60 FPS arcade brick-breaker mini-game for **KiddoPlay** inspired by *Many Bricks Breaker*, *Arkanoid*, *DX-Ball*, *Ricochet*, and *Shatter*. Built with **Canvas 2D** (TypedArray SoA physics + offscreen dirty-rect brick caching) and **100% procedural Web Audio** (offline PWA, zero ads, per-profile local storage, touch-first for iPhone Portrait & iPad Landscape plus desktop mouse/keyboard).

---

## 1. Anti-Slop Creative Direction & Identity Spec

> **Design Read**: Reading this as an arcade game module inside KiddoPlay for all-ages players (plus optional Kids Assist), in a tactile dark-vault arcade visual language with bespoke geometric iconography, dial **ENERGY 3 / RHYTHM 3 / MOTION 3** on the live playfield and victories, paired with **ENERGY 2 / RHYTHM 2 / MOTION 1** on menus, Armory, and modals so chrome stays calm while the arena shines.

### Core Identity Rules (Anti-Slop `DURING` Enforcement)
1. **Zero Emoji Slop (R-04)**: No Unicode emojis anywhere in the Brick Blitz Hub card, title, segment cards, HUD buttons, power-up badges, or Armory items. Every emblem, orb icon, heart, star, speed toggle, and segment crest is a handcrafted geometric SVG or Canvas vector glyph built specifically for Brick Blitz.
2. **Identity Motif**: **Chamfered Kinetic Vaults**. Structural walls, buttons, paddle chassis, and segment crests share a crisp 45-degree chamfered corner language with recessed inner channels, echoing the physical corridors of *Many Bricks Breaker* without falling into generic pill-shaped or glassmorphic AI templates (R-10, R-11, R-12).
3. **Disciplined Color Palettes per Segment (R-01, R-29, R-31)**:
   - Dark arena ground is a functional gameplay requirement (not a "tech" aesthetic default): up to 300 luminous balls and falling multiplier orbs require >= 10:1 luminance separation from the playfield floor so trajectories stay readable at high speed.
   - Each Segment restricts its active palette to **1 dark slate/charcoal ground + 2 brick material colors + 1 deliberate high-contrast accent** (zero generic blue-purple or purple-pink AI gradients).
   - Every HUD text color is verified against its exact background with `antislop-human/contrast-check.py` (>= 4.5:1 normal text, >= 3:1 large text & control borders, R-25).
4. **Dose Caps (R-10, R-12, R-13, R-19)**:
   - Zero `backdrop-filter` blur stacked across HUD cards (at most 1 modal scrim if needed; opaque chamfered dark surfaces keep GPU overhead low on iOS Safari).
   - Zero `ctx.shadowBlur` in live gameplay loops; glow is reserved exclusively for pre-baked ball/orb sprite stamps and the active Boss Core focus accent.
   - No idle pulsing/floating loops on menu cards; motion lives where it carries gameplay meaning (launches, impacts, chain blasts, segment-specific victories) and respects `prefers-reduced-motion: reduce` (R-19, R-39).
5. **Custom Hub Logo & Asset Concept (R-23 Confirmation)**:
   - **Hub Card Art (`renderBrickBlitzCardArtSvg`)**: Dark obsidian-slate frame featuring a crisp 45-degree chamfered steel T-corridor cracking open a dense emerald-and-amber beveled brick vault, with a bright white geometric launch ball splitting through a lime `x3` diamond gate into a fan of geometric kinetic balls above a sleek terracotta-orange chamfered paddle. No emojis, no generic sparkles.
   - **8 Segment Crests**: Unique geometric badges (Vault Keyhole, Prism Splitter, Detonator Crosshair, Pinball Bumper Star, Fortress Gate, Twin Wormhole Ring, Orbital Vortex, Citadel Crown) rendered as clean custom `<svg>` marks.

---

## 2. Locked Gameplay & Progression Decisions

| Area | Decision |
| --- | --- |
| **Title & ID** | `Brick Blitz` (`id: 'brick-blitz'`), registered as Mini-Game #14 in `src/core/registry.ts` (auto-triggers Hub New Game announcement per profile) |
| **Audience & Assist** | Challenging all-ages arcade default + optional **Kids Assist** toggle in Parent Gate (paddle +35% wider, ball speed -22%, debuffs disabled, extended aim line) |
| **2 Game Modes** | 1) **Campaign Gauntlet** (`8 Segments x 10 Levels = 80 Levels`, `240` Stars on Hub card): **3 Hearts** across the 10-level segment with zero refill between levels (rare in-level heart drop up to cap 3). Losing all 3 Hearts resets to **Level 1 of that Segment**. Completing Boss Level 10 unlocks the next Segment. 2) **Ironman Run**: all 80 levels back-to-back with **1 Heart Sudden Death**; dropping the last ball resets immediately to **Segment 1 Level 1** (tracks furthest level & high score). |
| **Carry-Over Rule** | Between levels inside one run: ball count & temporary buffs reset cleanly to 1 ball (preserving corridor aim & brick-calibrated multiplier math), while remaining **Hearts**, cumulative **Run Score**, and **Win-Streak Score Multiplier** (`x1.0` to `x3.0`) carry over. Finishing a level with `>= 100` active balls grants a **Swarm Clear Bonus** (+points & starts the next level with **2 launch balls**). |
| **Pause & Anti-Cheat Resume** | Auto-save checkpoint is written **only at the inter-level break screen**. Closing or quitting during that break allows resuming at the next level; force-quitting mid-level counts as a failed attempt (prevents resetting before the last ball drops). |
| **Controls & 3-State Layout** | Consistent portrait-aspect arena (`360 x 520` logical world units) across all devices so corridor geometry & bounce physics stay 100% identical. 1-finger drag anywhere in the lower play/thumb zone with comfortable vertical finger offset + desktop mouse drag & keyboard (`ArrowLeft`/`ArrowRight`/`A`/`D`, `Space` launch, `F` fast-forward, `P`/`Escape` pause). |
| **QoL Anti-Stuck Suite** | 1) **Aim-to-Launch** dotted guide with wall reflection preview before first shot (essential for narrow T-corridors). 2) **Auto-Angle Nudge** after 6 consecutive horizontal bounces with no brick hit. 3) **`2x` Fast-Forward** toggle anytime (auto-highlights when `<10%` bricks remain). 4) **Smart Homing Finish** gentle curve toward final `<=3` bricks if 8s pass with no hit. |
| **Meta-Rewards (Cosmetic Only)** | **8 Paddle Skins** & **8 Ball Trails** unlocked via Segment clears and Star milestones (strictly cosmetic so arcade difficulty stays honest) + **Hall of Records** per profile (Best Campaign Score, Max Simultaneous Balls, Furthest Ironman Level, Total Bricks Smashed). |
| **Parent Gate** | Toggle **Kids Assist**, toggle **Brick Blitz BGM**, and **Unlock All Segments & Cosmetics** (following existing KiddoPlay conventions). |

---

## 3. Brick-Count-Calibrated Multiplier & Power-Up Economy

A core design rule: **multiplier drops and arena multipliers are mathematically calibrated against each level's brick count and effective HP** (`src/games/brick-blitz/economy.ts`).

### Calibration Model
1. At level load, compute:
   - `B = destructibleBrickCount` (typically `100` to `780` bricks depending on layout class)
   - `E = totalEffectiveHP` (sum of brick HP, weighted `1.3x` for regenerating bricks and `1.5x` for boss shield cells)
   - `densityClass`: `'puzzle_armor'` (`B < 180`), `'mid_tactical'` (`180 <= B < 400`), `'dense_vault'` (`B >= 400`), or `'boss_arena'`.
2. **Paced Drop Bag (No RNG Starvation or Early Flooding)**:
   - Compute target orb drop budget: `targetDrops = clamp(Math.round(B * 0.048 + E * 0.012), 10, 42)`.
   - Compute dynamic drop spacing `bricksPerDrop = Math.max(4, Math.floor(B / targetDrops))`, modulated slightly by current `activeBalls`:
     - When `activeBalls <= 3` (early phase): guarantee first `+3` within the first `6 to 10` brick breaks and bias bag toward `+3`, `Wide`, and `x2`/`x3` so the run ramps up quickly.
     - When `4 <= activeBalls < 80` (ramp phase): balanced mix of `x3`, `+3`, segment signature orb, piercing power-ups (`Fireball`, `Laser`, `Mega Ball`), and debuffs (in Normal mode).
     - When `activeBalls >= 120` (swarm phase): lower raw `+3` frequency, shift toward `x3` Overcharge triggers, `Fireball`, and risk/reward debuffs (`-` Shrink, `÷2` Halve) to keep paddle positioning tense!
   - Dense vaults (`450-780` bricks) naturally receive higher `x3` and `+3` quotas so players reliably hit exhilarating 200-300 ball swarms; compact armor/puzzle stages (`100-180` bricks) allocate a higher share of penetration orbs (`Fireball`, `Laser`, `Mega Ball`, `Wide`) so small grids stay tactical instead of trivial.
3. **Smart Swarm Cap (`300` Active Physical Balls) + Hyper Overcharge**:
   - Hard physical pool limit = `300` balls (guarantees 60 FPS on iPhone/iPad Safari).
   - Any extra balls spawned by `x3`, `+3`, Split Gates, or Portals above `300` convert directly into **Overcharge Energy**:
     - Tier 1 (**Gold Overcharge**): `2x` brick damage, golden rim stamp, `x2` score bonus.
     - Tier 2 (**Solar Overcharge**): `3x` brick damage, solar trail flash, `x4` score bonus.
     - Tier 3 (**Nova Overcharge**): `5x` brick damage + mini splash shockwave on armored bricks, `x8` score bonus.

### Core Orbs & Debuffs (All Rendered with Distinct Shapes + Bold Symbols, Never Color Alone)
- **Positive Core Orbs**:
  - `+3` (Cyan hexagonal capsule): fires 3 new balls upward from paddle.
  - `x3` (Lime diamond-framed orb): triples every active ball in the arena (feeds Overcharge above 300).
  - `<<->>` (Emerald pill with outward chevrons): widens paddle `+40%` for `12s`.
  - `FIRE` (Vermilion flame-spear emblem): balls pierce normal bricks for `7s`.
  - `HEART` (Rose-coral geometric heart, rare cap 3 in Campaign): restores `+1` Heart if below max.
- **3 Hazard Debuffs (Red/Amber striped octagon frame + warning chevron, disabled in Kids Assist)**:
  - `-` (Amber-red inward clamp): shrinks paddle `-32%` for `10s`.
  - `FAST` (Crimson double-bolt chevron): boosts ball speed `+35%` for `8s`.
  - `÷2` (Warning split-slash octagon): halves active balls down to minimum `1` (high tension when dodging inside a rain of `x3` orbs).

---

## 4. The 8 Segments (80 Levels), Evolving Ambience & Distinct Victories

Every Segment introduces:
1. A distinct arcade lineage & arena mechanic + signature multiplier.
2. A disciplined 4-token color palette (`ground / primary / secondary / accent`).
3. A **10-Level Ambience Progression** (Lv 1 starts crisp & cool, shifts color temperature, background animation density, lighting contrast, and BGM harmonic layers every level up to intense Boss Lv 10).
4. A unique **Boss Core (Level 10)** with multi-phase shields & telegraphed hazards.
5. A **Dedicated Segment Victory Animation** (on-canvas choreography) & **Dedicated Segment Victory Sound Fanfare** (custom procedural synth cadence) so clearing each segment feels genuinely unforgettable.

| Seg | Name & Inspiration | Core Mechanic & Signature Multiplier | Palette (`Ground / Primary / Secondary / Accent`) + 1-Line Reason | 10-Level Ambience Evolution (Visual + Audio) | Boss Lv 10 & Unique Victory (Visual + Sound) |
| --- | --- | --- | --- | --- | --- |
| **1** | **Classic Vaults** (*Many Bricks Breaker*) | Indestructible steel T-corridors & vaults, Yellow Bomb Key Blocks that blow open pockets, dense green/lime brick grids (`350-750` bricks). Signature: **Classic `x3` Swarm + Key Chain Blasts**. | `#0D1114 / #2F9E44 / #6B7885 / #F5C518`. Deep charcoal maximizes white ball visibility; emerald bricks + steel walls honor the reference vault; gold highlights trigger keys. | **Visual**: Subtle recessed circuit scanlines + drifting dust motes warming from cool pine-slate (Lv 1) to high-contrast emerald-gold vault strobe (Lv 10). **Audio**: Crisp 8-bit square-wave arcade pulse adding bassline at Lv 4 and arpeggio at Lv 8. | **Boss**: *The Vault Lock* (4 armored corner latches guarding a pulsing golden core). **Victory**: Vault steel doors slide open with golden radial shutter beams + **Retro Chiptune Rising Arpeggio Fanfare**. |
| **2** | **Neon Splitters** (*Breakout / Hyper Breaker*) | Luminous in-arena **`x2` Split Gates** (balls passing through duplicate immediately) + layered 2-HP & 3-HP prism bricks. Signature: **Double-Pass Split Gates**. | `#10131C / #00B4D8 / #E07A5F / #B8F2E6`. Midnight ink lets cyan prism gates pop cleanly without purple-blue AI slop; warm coral marks high-HP armor. | **Visual**: Refracting diagonal light beams that sharpen in angle & parallax depth across Lv 1 to Lv 10. **Audio**: Clean synthwave pluck + gated snare entering at Lv 5, octave shimmer at Lv 9. | **Boss**: *Prism Monolith* (rotating hexagonal prism deflecting beams + toggling `x2` gate shields). **Victory**: Giant geometric prism shatters into sweeping cyan light ribbons + **Shimmering Synthwave Major-9th Chord Swell**. |
| **3** | **Blast Factory** (*DX-Ball*) | Chain-reaction **TNT Bricks**, brittle **Glass Bricks** (pierced even without Fireball), and **Regen Bricks** (repair after 6s if not cleared). Signature: **TNT Orb Cascades** (every 10-brick chain spawns bonus `+3`/`x3` orbs). | `#14100E / #D95D39 / #E9B44C / #FFF1C1`. Warm soot floor separates molten-orange TNT hazards and brass plating from white balls. | **Visual**: Rising foundry ember sparks & subtle heat-shimmer bands intensifying from warm copper (Lv 1) to furnace glow (Lv 10). **Audio**: Punchy industrial percussive synth + rhythmic anvil clicks escalating each level. | **Boss**: *Furnace Reactor* (ring of regenerating blast shields & periodic falling spark debuffs). **Victory**: Synchronized domino chain-detonation fireworks across the foundry frame + **Brass-Synth Stomp & Triumphant Drum Roll**. |
| **4** | **Pinball Arcade** (*Ricochet*) | Elastic **Pinball Bumpers** (high-speed rebound + `+1` bonus ball every 4 hits), **45-degree Deflector Wedges**, and **Star Switches** unlocking steel barriers. Signature: **Bumper Ball-Spawners & Combo Score `x2`**. | `#12151E / #E63946 / #F4D35E / #4CC9F0`. Classic cabinet slate frames crimson bumpers and brass rails with electric sky switches. | **Visual**: Animated arcade table chase-lights along outer rail shifting patterns per level (single chase -> alternating marquee -> full table flash at Boss). **Audio**: Funky FM-bass pinball groove with pitched bell chimes scaling up per level. | **Boss**: *Tilt Kingpin* (3 orbiting pinball bumpers shielding a central high-score spinner). **Victory**: Cabinet marquee jackpot light-chase + cascading mechanical bell ringers + **Pinball Jackpot Bell & FM Funk Riff**. |
| **5** | **Cyber Fortress** (*Arkanoid*) | Heavy **3-4 HP Titanium Bricks**, motorized **Sliding Steel Shutters** (opening/closing entry lanes on rhythm), and **Twin Laser Paddle** orb (`LASER` fires dual bolts for 8s). Signature: **Laser Barrage + Timed Breach Multipliers**. | `#0B1215 / #2EC4B6 / #5C6B73 / #FF9F1C`. Cold bunker teal and gunmetal steel frame bright amber shutter indicators and laser fire. | **Visual**: Moving blueprint telemetry ticks & radar sweep arcs speeding up from calm patrol (Lv 1) to red-alert bunker sweep (Lv 10). **Audio**: Tight driving cyber-techno bassline with crisp hi-hats & filter sweeps climbing by level. | **Boss**: *Aegis Gatekeeper* (twin sliding armor blast doors exposing a vulnerable reactor core). **Victory**: Fortress power-down sequence + twin victory laser salute crossing the arena + **Cyber-Synth Power-Chord Lock-In**. |
| **6** | **Portal Lab** (*Portal / Shatter*) | Linked **Wormhole Portals** (ball enters Portal A and exits Portal B as **2 balls** with brief cooldown) + directional **Wind/Magnet Flux Lanes** curving ball arcs. Signature: **Duplicating Wormholes**. | `#0F1419 / #38A3A5 / #F28482 / #F6BD60`. Clean laboratory charcoal pairs complementary teal/coral portal pairs so entry/exit links are immediately legible. | **Visual**: Subtle concentric flux rings & drifting ionized particles shifting from serene lab drift (Lv 1) to dual-vortex resonance (Lv 10). **Audio**: Atmospheric sci-fi arpeggio with resonant filter harmonics widening every level. | **Boss**: *Chrono Singularity* (teleports between 3 portal anchors while spawning defensive brick rings). **Victory**: Harmonic concentric portal rings expanding across the arena in sync + **Ethereal Glass-Pad Harmonic Resolution**. |
| **7** | **Gravity Foundry** (*Shatter / Super Breakout*) | Central **Gravity Vortex** gently bending ball orbits, **Descending / Marching Brick Rows** (if bricks reach the red floor line = instant defeat!), and **Mega Ball** orb (giant heavy sphere crushing even steel for 6s). Signature: **`x5` Frenzy Orb & Mega Crusher**. | `#110E12 / #C85A32 / #7D8CA3 / #F7D060`. Deep volcanic-iron ground grounds heavy rusted-copper marching blocks and bright solar gravity wells. | **Visual**: Slow orbital star-streaks & gravity ripple rings tightening toward center as levels approach the Boss. **Audio**: Deep pulsing sub-synth & tension ostinato increasing tempo from Lv 1 to Lv 10. | **Boss**: *Titan Press* (slowly descending crusher core whose armor must be cracked to push it back!). **Victory**: Zero-G shockwave lifting shattered geometric plates upward into orbit + **Deep Sub-Bass Drop & Heroic Brass Synth**. |
| **8** | **Chaos Citadel** (*Mega Mashup & Boss Rush*) | Maximum-density hybrid fortresses (`400-800` bricks) combining Corridors, Split Gates, TNT, Bumpers, Shutters, Portals & Vortexes! Signature: **Overdrive Fever** (chain combos auto-trigger `x3` bursts & temporary Fireball). | `#0B0C10 / #E5E7EB / #C1121F / #FFB703`. Stark obsidian-ivory-crimson-gold imperial contrast distinguishes the finale clearly from all prior segments. | **Visual**: Architectural light pillars & crisp geometric aurora shards intensifying from austere citadel calm (Lv 1) to golden overdrive storm (Lv 10). **Audio**: Grand rhythmic arcade-orchestral chiptune layering counter-melodies each level to full Boss finale. | **Boss**: *The Omni-Core* (3-phase citadel boss cycling Vault -> Portal -> Gravity shields). **Victory**: Grand Citadel Coronation choreography (golden geometric crown assembly + radial shockwaves + multi-wave trail fountain) + **Full Multi-Voice Triumph Anthem**. |

### Level Twists & 3-Star Targets (`levels.ts`)
- Every level declares a concise visual **Twist Tag** (icon + 2-3 words, e.g. `KEY VAULT`, `SPLIT GATE`, `CHAIN TNT`, `BUMPER LOCK`, `SLIDING GATE`, `PORTAL LOOP`, `DESCEND WALL`, `BOSS CORE`) shown briefly in the intro banner and HUD.
- **3-Star Criteria** per level:
  - `1 Star`: Clear the level.
  - `2 Stars`: Clear within target par time OR achieve `>= 50` peak simultaneous balls / `>= 3x` combo streak.
  - `3 Stars`: Clear **without losing a Heart on that level** AND hit the level's Star Challenge (e.g. par time, swarm peak, or clean boss clear).

---

## 5. Performance Optimization Architecture (60 FPS Guarantee)

Multiplying balls via `x3` orbs, Split Gates, and Portals inside a 600-800 brick grid is the primary performance risk on mobile Safari (iPad/iPhone). The architecture eliminates GC pauses, O(N*M) collision spikes, and GPU blur bottlenecks by design:

### 1. Zero-Allocation Simulation Hot Loop (TypedArray Structure-of-Arrays)
- **Ball Pool (`MAX_BALLS = 300`)**: Stored in pre-allocated typed arrays (`ballX`, `ballY`, `ballVx`, `ballVy`, `ballRadius`, `ballTier`, `ballFireSec`, `ballMegaSec`, `ballPortalCd`, `ballNoHitBounces`, `ballTrailX`, `ballTrailY`, `ballTrailIdx`) plus integer `ballCount`.
  - Spawning writes into index `ballCount++`.
  - Removing a dropped ball performs O(1) swap-with-last (`index = ballCount - 1`).
  - Zero `new Ball()`, zero `.filter()`, zero closure allocations inside `step(dt)`.
- **Orb Pool (`MAX_ORBS = 48`)**, **Particle Pool (`MAX_PARTICLES = 240`)**, **Shockwave Pool (`MAX_SHOCKWAVES = 24`)**, **Floating Popup Pool (`MAX_POPUPS = 32`)**: All fixed-capacity ring buffers / swap-remove pools.

### 2. O(1) Spatial Grid Collision & Sub-Step Anti-Tunneling
- Static and armored bricks occupy a flat grid (`GRID_COLS = 28`, `GRID_ROWS = 32`, max `896` cells) stored in typed arrays (`brickKind: Uint8Array`, `brickHp: Uint8Array`, `brickMaxHp: Uint8Array`, `brickColorIdx: Uint8Array`, `brickRegenTimer: Float32Array`).
- Each ball queries **only** the grid cell range `[minCol..maxCol] x [minRow..maxRow]` overlapped by its circle bounds (typically 1-4 cells).
- **Sub-Stepping**: If `speed * dt > 0.45 * ballRadius`, the ball's movement splits into `2-3` micro-steps so fast/2x balls never tunnel through 1-tile steel corridor walls!
- Estimated collision cost for 300 balls: `< 0.35ms` per frame on mobile JS engines.

### 3. Dirty-Rect Offscreen Brick Layer Caching (Canvas 2D)
- Drawing 750 beveled bricks every frame destroys mobile frame rate.
- `renderer.ts` maintains an **offscreen `brickCanvas`** sized to logical arena * capped DPR (`Math.min(devicePixelRatio, 2)`).
- On level load, all static bricks render ONCE to `brickCanvas`.
- Whenever a brick is damaged, healed, or destroyed, `engine.ts` pushes its integer cell index into a flat `dirtyBrickCells: Uint16Array` queue.
- Each frame, `renderer.ts` only clears & redraws those dirty cells on `brickCanvas`, then executes **1 single `ctx.drawImage(brickCanvas, 0, 0)`** onto the main canvas!
- Moving obstacles (Seg 5 sliding shutters, Seg 7 marching rows, Boss Core) draw cleanly in the lightweight dynamic overlay pass.

### 4. Pre-Baked Sprite Stamp Pools & Zero `shadowBlur`
- **Strict Rule**: `ctx.shadowBlur` is NEVER used in the per-frame loop.
- On segment load or cosmetic change, `renderer.ts` pre-renders crisp offscreen `32x32` sprite stamps (with subtle baked glow/specular bevel) for: Normal Ball, Gold/Solar/Nova Overcharge Balls, Fireball, Mega Ball, and every Orb/Debuff badge.
- Drawing 300 balls becomes 300 integer-aligned `ctx.drawImage()` blits (`< 0.5ms`).
- **Adaptive Trail LOD**:
  - `ballCount <= 60`: 5-point tapered trail.
  - `61..150`: 3-point crisp streak.
  - `151..300`: 1 fast directional motion streak per ball (looks sharper when 300 balls fill the screen AND cuts draw calls by 80%).

### 5. Audio Polyphony Gate & Limiter
- At 300 balls, dozens of bricks shatter per second.
- `audio.ts` enforces:
  - Minimum `28ms` cooldown between brick-break chimes (pitched sequentially along the segment's pentatonic/harmonic scale so dense swarms sound like a sparkling cascade, never harsh clipping noise).
  - Global cap of `8` simultaneous SFX voices + a shared Web Audio `DynamicsCompressorNode` on the Brick Blitz master bus.
  - Immediate pause/suspend on `document.hidden` and full node disconnect on unmount.

### 6. Deterministic Fixed-Timestep Loop
- Clamp `rawDt <= 0.033s`, step physics in fixed `1/60s` increments (2 fixed steps per animation frame when `2x Fast-Forward` is ON so physics & collisions remain 100% deterministic at `2x` speed!).

---

## 6. Storage Contract & Core KiddoPlay Integration

### `src/core/types.ts` & `src/core/storage.ts` (`CURRENT_VERSION: 15 -> 16`)
```ts
export type BrickBlitzMode = 'campaign' | 'ironman';

export interface BrickBlitzRunCheckpoint {
  mode: BrickBlitzMode;
  segmentIndex: number; // 0..7
  levelInSegment: number; // 0..9 (saved ONLY at inter-level break screen)
  hearts: number;
  score: number;
  streak: number;
  nextLaunchBalls: number; // 1 normally, 2 after >=100 ball Swarm Clear Bonus
}

export interface BrickBlitzProgress {
  /** Highest unlocked segment (1..8). Segment 1 unlocked from start. */
  highestUnlockedSegment: number;
  /** Level ID (1..80) -> best stars earned (1..3); 240 stars total on Hub card */
  starsByLevel: Record<number, number>;
  /** Segment index (1..8) -> best gauntlet run score */
  bestScoreBySegment: Record<number, number>;
  /** All-time Hall of Records */
  bestCampaignScore: number;
  bestIronmanLevel: number; // 0..80
  bestIronmanScore: number;
  maxSimultaneousBalls: number;
  totalBricksSmashed: number;
  /** Cosmetics (purely visual) */
  unlockedPaddleIds: string[];
  selectedPaddleId: string;
  unlockedTrailIds: string[];
  selectedTrailId: string;
  /** Inter-level checkpoint (null when not at a break screen or after mid-level quit) */
  checkpoint: BrickBlitzRunCheckpoint | null;
}

export interface BrickBlitzSettings {
  /** Wider paddle, slower balls, no debuffs, longer aim guide. Default false. */
  kidsAssist: boolean;
  /** Procedural segment & level BGM. Default true. */
  bgmEnabled: boolean;
}
```
- Backward-compatible v1..v15 -> v16 migration initializes `brickBlitz` per profile (`dino`, `bunny`, `fox`) and global `brickBlitzSettings`.
- Store actions: `recordBrickBlitzLevelClear`, `recordBrickBlitzRunEnd`, `saveBrickBlitzCheckpoint`, `clearBrickBlitzCheckpoint`, `selectBrickBlitzCosmetic`, `setBrickBlitzSettings`, `unlockAllBrickBlitz`.

---

## 7. Multi-Agent Orchestration Plan (This Session = Orchestrator)

This main session acts as the **Orchestrator**. It locks shared TypeScript contracts first, spawns specialist sub-agents in parallel waves with strict non-overlapping file ownership, reviews outputs against `antislop` + performance budgets, and runs final integration & verification.

### Orchestration Dependency Graph

```text
Wave 1 (Orchestrator: Core Contracts & Storage)
  ├── src/games/brick-blitz/types.ts
  ├── src/core/types.ts
  ├── src/core/storage.ts + src/core/storage.test.ts
  └── Unblocks Wave 2 (4 parallel sub-agents with zero file overlap!)
        │
        ├──► Agent A: Game Engine & Physics Engineer (Model: inherit / High)
        │      Owns: engine.ts, economy.ts, engine.test.ts
        │
        ├──► Agent B: Level & Campaign Architect (Model: inherit / High)
        │      Owns: segments.ts, levels.ts, levels.test.ts
        │
        ├──► Agent C: Visual, Art & Ambience Engineer (Model: inherit / High, antislop)
        │      Owns: themes.ts, icons.ts, cosmetics.ts, renderer.ts, victories.ts
        │
        └──► Agent D: Procedural Audio & Adaptive Music Engineer (Model: flash / Medium-High)
               Owns: audio.ts, music.ts
        │
        ▼ (All Wave 2 agents report complete & type-check clean)
Wave 3 (1 Specialist Sub-Agent: UI, Responsive Layout & Hub Wiring)
  └──► Agent E: UI & Hub Integration Engineer (Model: inherit / High, antislop + layoutmobile + human)
         Owns: BlitzMenuView.ts, BlitzArmoryModal.ts, BlitzPlayView.ts, index.ts,
               src/core/registry.ts, src/ui/icons.ts, src/ui/ParentGateModal.ts,
               src/main.ts, src/styles/main.css, README.md
        │
        ▼
Wave 4 (1 Specialist Sub-Agent + Orchestrator Final Gate)
  └──► Agent F: QA, Performance & Anti-Slop Auditor (Model: inherit / High)
         Runs: pnpm test, pnpm build, 300-ball headless frame-time benchmark,
               antislop-human contrast-check.py across all 8 segment palettes & UI states,
               live Orca browser click-through & visual audit (Phone Portrait + Tablet + iPad Landscape).
```

### Sub-Agent Charters & Effort Allocation

| Agent | Role & Effort/Model | Exact Owned Files | Key Deliverables & Guardrails |
| --- | --- | --- | --- |
| **Orchestrator** (This Session) | Coordinator & Contract Owner | `src/games/brick-blitz/types.ts`, `src/core/types.ts`, `src/core/storage.ts`, `src/core/storage.test.ts` | Locks shared data structures & engine/renderer/audio interfaces before Wave 2. Reviews every wave, integrates edge cases, guarantees zero type drift. |
| **Agent A** | **Physics & Simulation Engine Engineer** (`inherit`, high effort) | `src/games/brick-blitz/economy.ts`, `src/games/brick-blitz/engine.ts`, `src/games/brick-blitz/engine.test.ts` | Pure TS (zero DOM). SoA TypedArray 300-ball pool, O(1) grid collision + sub-step anti-tunneling, dirty-cell queue, brick-calibrated multiplier bag, Smart Swarm Cap + Hyper Overcharge, all 8 segment mechanics & 8 Boss Cores, 3 debuffs, QoL (Aim, Auto-Nudge, 2x, Smart Homing), unit tests + 300-ball performance benchmark (`<2ms/frame` sim budget). |
| **Agent B** | **Level & Campaign Architect** (`inherit`, high effort) | `src/games/brick-blitz/segments.ts`, `src/games/brick-blitz/levels.ts`, `src/games/brick-blitz/levels.test.ts` | Designs all 8 Segment definitions + **80 unique non-monotonous levels** (using handcrafted architectural templates, symmetry/pixel-art builders, corridor mazes, portal/bumper/shutter layouts, and 8 unique Boss arenas) + per-level ambience mood steps + Vitest solvability/reachability validator verifying every level has valid destructible bricks, launch clearance, and calibrated economy params. |
| **Agent C** | **Visual, Art & Ambience Engineer** (`inherit`, high effort; loads `antislop` + `antislop-ui`) | `src/games/brick-blitz/themes.ts`, `src/games/brick-blitz/icons.ts`, `src/games/brick-blitz/cosmetics.ts`, `src/games/brick-blitz/renderer.ts`, `src/games/brick-blitz/victories.ts` | Zero emojis! Bespoke SVG Hub Card Art, 8 custom geometric Segment Crests, crisp vector Orb/HUD icons, 8 Paddle Skins + 8 Ball Trails, offscreen dirty-rect brick canvas cache, baked sprite stamp pool (zero `shadowBlur`), 8 animated background ambience renderers evolving across Lv 1 to Lv 10, and **8 completely distinct per-segment Canvas Victory Animations**. |
| **Agent D** | **Procedural Audio & Music Engineer** (`flash`, medium-high effort) | `src/games/brick-blitz/audio.ts`, `src/games/brick-blitz/music.ts` | 100% Web Audio procedural engine using `audioManager.getSharedContext()`. Rate-limited polyphony gate (`28ms` brick cooldown, max 8 voices, `DynamicsCompressorNode`), segment-scaled musical combo chimes, distinct SFX for every orb/debuff/mechanic, 8 adaptive procedural BGM loops evolving Lv 1 to Lv 10, and **8 distinct per-segment Victory Sound Fanfares**. |
| **Agent E** | **UI, Responsive Layout & Hub Integration Engineer** (`inherit`, high effort; loads `antislop`, `antislop-ui`, `antislop-layoutmobile`, `antislop-human`) | `src/games/brick-blitz/BlitzMenuView.ts`, `src/games/brick-blitz/BlitzArmoryModal.ts`, `src/games/brick-blitz/BlitzPlayView.ts`, `src/games/brick-blitz/index.ts`, `src/core/registry.ts`, `src/ui/icons.ts`, `src/ui/ParentGateModal.ts`, `src/main.ts`, `src/styles/main.css`, `README.md` | 3-state responsive layout (Phone Portrait / Tablet / iPad Landscape), zero-emoji vector HUD, 44x44px tap targets, keyboard navigation (`Tab`, `Enter`, `Escape`, arrow steering), WCAG AA contrast verified, Campaign & Ironman launcher, Armory skin/trail selector, Hall of Records, inter-level Resume modal, Game Over ("Back to Level 1" clear tension), and Parent Gate wiring. |
| **Agent F** | **QA, Performance & Anti-Slop Auditor** (`inherit`, high effort; loads `antislop` Delivery Gate) | Read-only audit + report (or targeted fixes handed back to Orchestrator) | Runs `pnpm test`, `pnpm build`, 300-ball simulation stress test, `contrast-check.py` on all 8 segment palettes & HUD pairs, live Orca embedded browser verification across `390x844` (iPhone), `820x1180` (iPad Portrait), and `1180x820` (iPad Landscape), verifying every interactive control (R-35) and zero console errors. |

---

## 8. File Map Summary

### Core Updates (Existing Repo Files)
- `src/core/types.ts`
- `src/core/storage.ts` & `src/core/storage.test.ts`
- `src/core/registry.ts`
- `src/ui/icons.ts`
- `src/ui/ParentGateModal.ts`
- `src/main.ts`
- `src/styles/main.css`
- `README.md`

### New Module (`src/games/brick-blitz/`)
1. `types.ts`: Shared immutable interfaces, enums, constants (`MAX_BALLS = 300`, `GRID_COLS = 28`, `GRID_ROWS = 32`), and typed-array pool structs.
2. `segments.ts`: Metadata, mechanics, star targets, and twist definitions for all 8 Segments.
3. `levels.ts` & `levels.test.ts`: 80 handcrafted/curated level blueprints + per-level ambience curve + automated solvability test suite.
4. `economy.ts`: Brick-count & effective-HP calibrated multiplier pacing bag + Overcharge tier formulas.
5. `engine.ts` & `engine.test.ts`: Pure TS SoA physics simulation, spatial grid collisions, all 8 segment mechanics & Boss Cores, scoring, and 300-ball stress benchmark test.
6. `themes.ts`: 8 disciplined anti-slop segment color palettes + 10-step per-level ambience lighting & particle descriptors.
7. `icons.ts`: Zero-emoji bespoke SVG library (Hub Card Art, 8 Segment Crests, Orb glyphs, HUD action icons, Hearts, Stars, Trophy).
8. `cosmetics.ts`: 8 unlockable Paddle Skins & 8 unlockable Ball Trails (distinct silhouettes & visual craft).
9. `victories.ts`: 8 unique per-segment Canvas victory animation choreographies.
10. `renderer.ts`: High-FPS Canvas 2D renderer (offscreen dirty-rect brick cache, pre-baked sprite stamps, adaptive trail LOD, ambience backdrop engine, Boss & victory overlay renderer).
11. `audio.ts`: Polyphony-gated Web Audio SFX engine + 8 distinct per-segment Victory Fanfares.
12. `music.ts`: 8 distinct procedural segment BGM loops with per-level layer & tempo evolution.
13. `BlitzMenuView.ts`: Campaign Segment Map, Ironman Run card, Resume banner, Hall of Records, and Armory launcher.
14. `BlitzArmoryModal.ts`: Paddle Skins & Ball Trails preview/equip modal with live Canvas mini-preview.
15. `BlitzPlayView.ts`: Responsive 3-state game shell, pointer/keyboard controls, live HUD, Pause/Break/Victory/Game-Over overlays.
16. `index.ts`: Exports `brickBlitzGame: MiniGameDefinition`.

---

## 9. Verification & Delivery Gate Checklist

Before marking **Brick Blitz** complete, the Orchestrator + Agent F must verify and report concrete evidence for every item:
- [ ] `pnpm test` passes 100% (including storage migration v15->v16, all 80 level solvability checks, brick-calibrated multiplier pacing tests, and 300-ball physics stress benchmark).
- [ ] `pnpm build` (`tsc --noEmit && vite build`) passes cleanly with zero TypeScript or bundler errors.
- [ ] **Performance Gate**: 300 active balls + 700 bricks simulation step stays `< 2.0ms` average in Node/Vitest stress test and sustains smooth 60 FPS rendering in live browser test without `shadowBlur` or per-frame heap spikes.
- [ ] **Anti-Slop Gate**: Zero emojis in Brick Blitz UI/icons, zero em dashes in UI copy, all 8 segment palettes & HUD text pairs verified >= 4.5:1 (normal) / >= 3:1 (large/borders) via `contrast-check.py`, distinct visual identity & non-monotonous victory animation/sound per segment.
- [ ] **Responsive & Interactive Click-Through (R-03, R-35)**: Tested in Orca embedded browser at iPhone Portrait (`390x844`), Tablet (`820x1180`), and iPad Landscape (`1180x820`) with zero horizontal overflow, >= 44px tap targets, working keyboard controls, Campaign Gauntlet defeat reset, Ironman 1-heart reset, Armory cosmetic switching, and Parent Gate toggles (`Kids Assist`, `BGM`, `Unlock All`).
