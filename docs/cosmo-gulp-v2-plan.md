# Cosmo Gulp v2: Living City Overhaul Plan

Classification: INTERNAL

Status: **signed off 2026-12-31. Phase 1 (one finished stage) in progress.** Phase 2 waits for the user's review of that stage.
Replaces the matching parts of [cosmo-gulp-plan.md](./cosmo-gulp-plan.md) (v1). Anything not mentioned here stays as v1: title, shelf, chrome palette, Hangar, tap-and-drag, audio engine, Parent Gate.
Research: [hole-io-research.md](./hole-io-research.md). Style contract: [DESIGN.md](../DESIGN.md).

---

## 1. What went wrong in v1 (measured 2026-12-31)

Measured on the running game, Chapter 1 Part 1, headless Chrome on this Mac. "Weak GPU" means software rendering, which is a stand-in and not a real phone.

| Your feedback | Cause | Evidence |
|---|---|---|
| "Kaya render 240p", solid colours | **Textures never reach the GPU on first load.** `loadCachedTexture` in `assets.ts` first uploads an 8x8 placeholder, then swaps in the real PNG on the same texture. WebGL storage cannot change size, so the upload is rejected and the 8x8 placeholder stays. | `glTexSubImage2D: Offset overflows texture dimensions` on every fresh launch. Freeing the texture before the swap removed all the errors and the art appeared. |
| Still blurry once textures load | One 384 px image is stretched over a 120-unit wide ground: 3.2 texels per world unit. | About 25 screen pixels per texel on a tablet at the starting zoom. |
| Blurry on slower devices | The resolution guard only goes down, never back up. It can fall to 1.0, and antialiasing is off on phones. | Dropped from 1.75 to 1.35 within seconds on the weak GPU. |
| One-colour assets | The random colour multiplies the whole object, including wheels, windows and trim. | `assetPool.ts` `writeInstance`, visible in every screenshot. |
| Hole not readable | It is a see-through sticker laid on the ground, and the pilot covers its front edge. | Screenshot. |
| Not a city | Props are scattered at random in circles. There are no roads, blocks or districts. | `levels.ts` |
| Laggy | See the cost split below. | |

### Lag: the earlier diagnosis was incomplete

The previous session blamed a full upload each time something is eaten, plus 43,000 triangles. Two corrections:

1. The upload happens **every frame**, not per bite. `staticPropsDirty` is set to `true` in 8 places and never set back to `false`. That is 29 buffer uploads and 82 KB per frame.
2. It is still not the main cost on the weak GPU. One phone-size frame takes 35.9 ms:

| Test | Frame | Meaning |
|---|---|---|
| As shipped, uploads off | 35.9 ms | baseline |
| Re-upload every prop matrix | 37.4 ms | uploads add about 4% |
| Hide all props, particles and shadows | 29.1 ms | they cost about 19% |
| Half the pixel ratio | 13.8 ms | **most of the cost is filling pixels** |

So filling pixels gets fixed first, then triangles, then uploads. Sharpness and speed compete for the same budget, which is why section 5 has an explicit pixel budget.

Two more causes of uneven motion, found by reading the code: the simulation uses a variable time step, and it caps at 50 ms, so below 20 FPS the game also runs in slow motion.

**Not proven:** on this Mac's real GPU the game holds 120 FPS, so your lag did not reproduce here. ASSUMPTION: the weak-GPU split resembles your device. Section 9 closes this with a test on the real device.

---

## 2. Locked decisions (your answers, Q1 to Q6)

1. Deep, dark 3D hole with a strong rim and a small alien pilot. Crisp picture.
2. Real 3D toy city with multi-colour, multi-part assets, in 5 different chapters.
3. 4 to 7 rivals in every stage, `LV 1..10` on every player, eat or be eaten.
4. Moving traffic, score popups, live leaderboard, street power-ups.
5. Open city from the first second, no gates.
6. The full performance package.

---

## 3. The hole

- **A real opening.** Draw order does the work, with no stencil and no custom ground shader:
  1. pit walls, pit floor and props
  2. an invisible disc that only writes depth at the opening
  3. the ground, which the disc blocks inside the opening
  4. the rim
- Falling cars and towers therefore pass below street level and are cut off by the edge of the hole.
- **Pit:** `#050812` floor, walls that fade from teal to black, and a slow star swirl deep inside. Depth grows with radius.
- **Two-tone rim:** cream `#FFF3D1` inside, dark teal `#0A2E36` outside. No single colour stands out on every ground, so two are used:

| Ground | Cream lip | Dark edge | Best |
|---|---|---|---|
| Road `#5C6672` | 5.28 | 2.47 | 5.28 |
| Paving `#D9D2C0` | 1.36 | 9.56 | 9.56 |
| Grass `#78B95C` | 2.14 | 6.10 | 6.10 |
| Sand `#EAD49A` | 1.32 | 9.87 | 9.87 |
| Farm `#B3B457` | 1.98 | 6.58 | 6.58 |
| Carnival `#6B4F80` | 6.22 | 2.10 | 6.22 |
| Metro `#2C4358` | 9.26 | 1.41 | 9.26 |

  Cream against the pit is 18.09:1. The "10:1 against the road" offered in Q1 is not reachable on mid-grey asphalt. At least 5:1 on every ground replaces it.
- **Pilot:** sits outside the far rim, at most 20% of the hole's width, and never overlaps the opening. Hangar pilots, rings and trails all carry over. Rings restyle the rim, but keep its light and dark pair.

---

## 4. The city

### Layout
- A grid of 5x5 blocks, about 130x130 units, built from a seed per part. Each block gets a district type:

| District | Contents | Feeds |
|---|---|---|
| Park | flowers, benches, pond, fountain, playground | LV 1-2 |
| Street edge | hydrants, cones, bins, lamps, mailboxes, bus stops | LV 1-3 |
| Parking and road | cars, vans, buses, trucks | LV 3-5 |
| Shops and homes | kiosks, shops, townhouses, trees | LV 4-7 |
| Downtown | apartments, offices, landmark | LV 7-10 |

- The player always starts in a park with at least 25 edible things in view.
- **The ground is geometry, not one big picture:** roads, kerbs, lane marks, crossings, lawns and ponds are flat coloured shapes merged into one mesh. Edges stay sharp at every zoom. It has no texture: a fine grain was tried and removed, because it more than doubled the frame cost and could barely be seen.

### Assets
- 47 kinds of object, up from 28, most with 2 to 4 different shapes. Each has at least 3 material colours.
- Organised by family, one file each under `art/`: street, nature, toys, figures, vehicles, buildings, landmarks, pickups. All are built with one shared kit (`art/toyKit.ts`), so they look like one set.
- All props share one material and are drawn in one or two calls (`BatchedMesh`), so more variety costs no extra draw calls.
- **Colour fix:** each vertex is marked "main colour", "second colour" or "fixed". Random colours only touch body, wall, roof or awning. Tyres, glass, lamps and trunks keep their own.
- Buildings combine a base, a middle and a roof, so a few parts make many buildings.
- Built once per session and reused, as you asked in v1.

### Chapters

| Ch | City | What makes it different | Landmark |
|---|---|---|---|
| 1 | Sunny Toytown | classic streets, park, school bus | Clocktower |
| 2 | Golden Farm Town | dirt lanes, crop fields, market square, tractors | Barn and Windmill |
| 3 | Coral Beach City | promenade, beach side, pier, ice-cream vans | Ferris Wheel |
| 4 | Candy Carnival City | fairground lanes, tents, donut rollers | Cake Carousel |
| 5 | Starlight Future City | glowing lanes, monorail, hover taxis | Spaceport |

### City life
- 8 to 14 vehicles on fixed lane loops. They stop for a hole that is too small to eat them and can be eaten once it is big enough.
- Balloons and toy figures in parks. Toy figures hop away and are never shown hurt.

---

## 5. Sharp and smooth

### Pixels
- Pixel ratio comes from a budget: at most 3.2 MP on touch devices and 5.2 MP on desktop, capped at 2.5. iPad at 1024x768 gets its full 2.0, and a 390x844 phone gets 2.5 (v1: 1.75).
- The guard steps down under load, **never below 1.5** on high-density screens, and steps back up after 10 stable seconds. Traffic and decoration are trimmed before sharpness.
- Antialiasing on everywhere. Textures are painted with canvas once per session instead of downloaded, so they cannot fail to load. The v1 PNG files and their bake script go away.

### Budgets

| Item | v1 measured | v2 limit | v2 measured, Part 1 |
|---|---|---|---|
| Triangles per frame, LV 1 to 4 | 43,102 | 20,000 | 14,100 to 18,200 portrait, up to 25,000 landscape |
| Triangles per frame, LV 6 (end of Part 1) | 43,102 | 35,000 | 26,900 portrait, 36,100 landscape |
| Triangles per frame, LV 10 | 43,102 | 35,000 | **over the limit:** 51,000 portrait, 60,500 landscape, before anything is eaten |
| Draw calls | 40 | 45 | 12 to 15 |
| Buffer uploads per frame | 29 | 6 | 4 (median, in play) |
| Upload size per frame | 82 KB | 12 KB | 4.7 KB (median), 8.4 KB (highest) |
| Full-screen see-through layers | not measured | 0 | 0 |
| Shadow maps | 0 | 0 | 0 |
| Texture files | 299.8 KB | 0 | 0 |
| Weak-GPU frame, phone, LV 1, at v1's pixel count, antialiasing off as in v1 | 35.9 ms | 22 ms | 18.3 ms |
| Same, antialiasing on (what v2 ships) | not measured | none set | 33.6 ms |
| Same as the row above, LV 10 | not measured | none set | 54.8 ms |

The triangle limit was raised from 16,000: with one or two draw calls for all props, triangles are a smaller cost than filling pixels. The wider view after your first try pushes LV 10 over the limit. On the weak GPU that costs about 6 ms more. Part 1 ends at LV 6, so this is a Phase 2 item: a simpler far model for whole blocks.

Antialiasing costs about 15 ms on the simulated weak GPU. It stays on because blur was a main complaint. ASSUMPTION: real phone GPUs do it far more cheaply than this software renderer. The device review in section 9 decides.

### How
- Ground drawn after props and sky drawn last, so hidden pixels are skipped. Baked shading on the ground.
- Still props and moving props use separate pools. Eating one thing updates one slot.
- Off-screen blocks are skipped. Tiny props disappear once the camera is high enough that they are only specks.
- Simulation at a fixed 60 steps per second, with positions blended between steps. No slow motion.
- **Steering (changed after your first try):** while the finger or mouse is held, the hole heads for it, measured from the hole itself. It rests when the pointer is on the hole and reaches full speed just past the rim. The camera follows the blended position.
- **Zoom (changed after your first try):** each level widens the view by 12 to 17%.
- **City edge:** the camera stays back near the edge, so streets fill the screen and the hole moves off centre instead.
- **Too big to eat:** pushing against such a thing makes it wobble and shows the level it needs, for example `LV6`.
- **Orientation:** the view adapts live to portrait and landscape. A phone on its side gets a one-row HUD.
- The HUD only touches the page when a value changes.

---

## 6. Rivals and levels

### Levels (tuned by the pacing test in section 9)

| LV | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Radius | 1.25 | 1.6 | 2.0 | 2.5 | 3.1 | 3.8 | 4.65 | 5.6 | 6.8 | 8.2 |
| XP | 0 | 18 | 58 | 150 | 360 | 750 | 1010 | 1280 | 1590 | 2100 |

### Eat or be eaten
- At least 1 level higher and covering the other hole's centre: it gets eaten. Same level: both bounce.
- Every hole shows a level badge with an XP ring. Signs use **shape as well as colour**: edible rivals get a round bite mark, dangerous ones get a spiked rim. A child who cannot read numbers can still tell.
- Eating a rival gives a large XP jump, and it returns later at a lower level.

| | Cozy | Arcade | Turbo |
|---|---|---|---|
| Player gets eaten | safe bounce, small XP loss, never loses a level | back in 3 s, 1 level lower | back in 3 s, 1 level lower |
| Rival level cap | player +1 | player +3 | none |
| Rivals hunt the player | no | sometimes | yes |
| Timer | none | yes | yes, tighter |

- After returning: a clear spot away from bigger rivals and 2 seconds of protection.
- Rivals cannot take the landmark or relics, so a stage can always be finished.
- Rival styles: Grazer (eats nearby), Racer (heads for dense blocks), Hunter (chases smaller holes), Sneak (follows big holes for leftovers).

### Juice
- Pooled in-world popups: `+10`, `LV UP!`, `CHOMP!`.
- Leaderboard: top 3 plus the player, with portrait and level. Compact on phones.
- Street power-ups: **Magnet**, **Turbo**, **Star Crate**. Rivals want them too.

---

## 7. Stages

| Part | Goal | Rivals | Twist |
|---|---|---|---|
| 1 | Reach `LV 6` | 4 | learn the city |
| 2 | Eat 12 signature toys | 5 | chapter toy and city event |
| 3 | Be `#1` | 6 | rival rush |
| 4 | Eat the landmark | 7 | full downtown, then Mega Sweep |

- Target length 2.5 to 4 minutes, as in v1. The 70-star total, 3 relics per part, combo and Magnet Surge stay. Star scores (2 stars / 3 stars): parts 1 and 2 35,000 / 55,000, part 3 50,000 / 85,000, part 4 85,000 / 135,000.
- **Free Sweep** stays rival-free and calm.
- **Rival Scramble** changes, because every stage now has rivals: eaten rivals stay out, and the last hole standing or the leader at 3:00 wins.
- **Tutorial** stays zero-text and gains a fourth step: eat a smaller rival.

---

## 8. Team and file ownership

Each agent edits only its own files. Every visual or UI agent loads `antislop`, `antislop-ui` and `antislop-human`, and reads `DESIGN.md` first. Files are under `src/games/cosmo-gulp/` unless a path is given.

| # | Role | Model | Files | Why this model |
|---|---|---|---|---|
| 0 | Coordinator | main session (Opus) | `types.ts`, `catalog.ts`, `art/toyKit.ts`, `art/atlas.ts`, `art/propMaterial.ts`, `art/index.ts`, `src/core/*`, `src/ui/parent/games.ts`, `DESIGN.md` | contracts, integration, review |
| 1a | Building and ground artist | Opus | `art/buildings.ts`, `art/landmarks.ts`, `art/ground.ts`, `art/tiles/buildings.ts` | the look was the largest complaint, so it gets two artists |
| 1b | Vehicle, street and toy artist | Opus | `art/street.ts`, `art/nature.ts`, `art/toys.ts`, `art/figures.ts`, `art/vehicles.ts`, `art/pickups.ts`, `art/tiles/small.ts` | these are the largest things on screen at LV 1 |
| 2 | Engine and rival AI | Opus | `engine.ts`, new `rivals.ts`, new `traffic.ts`, new `cityLayout.ts`, `levels.ts`, `spatialHash.ts`, tests | rules, balance, determinism |
| 3 | Renderer and performance | Opus | `renderer.ts`, `models.ts`, `ambiences.ts`, `assets.ts`, new `propBatches.ts`, new `popups.ts` | hole draw order and frame budget |
| 4 | HUD, controls, tutorial | Sonnet | `CosmoGulpPlayView.ts`, `CosmoGulpMenuView.ts`, `HangarModal.ts`, `controls.ts`, `icons.ts`, `styles.css`, `index.ts` | clear patterns already exist |
| 5 | Sound | Sonnet | `audio.ts`, `music.ts` | small: new events on a working engine |
| 6 | QA | Sonnet | no source files, reports only | fresh eyes, scripted checks |

---

## 9. Order of work

v1 built all 20 levels before you saw one. v2 stops for your review after one stage.

**Phase 0, foundation (0).** Fix the texture upload and the flag that never resets. Lock the types.

**Phase 1, one finished stage (1a to 5 in parallel, then 6).** Only Chapter 1 Part 1, but complete: city, hole, rivals, levels, traffic, popups, sound.
**Gate: you play it on your own device. Phase 2 starts only after your OK.**

**Phase 2, the rest (1a, 1b, 2, 3, 5).** Chapters 2 to 5, all 20 parts, both extra modes, tutorial step 4.

**Phase 3, QA (6, then 0).**

### Checks
- `pnpm test` and `pnpm build` green.
- **Pacing test:** a scripted player runs all 20 parts in Cozy. Every part must finish, in 2 to 4 minutes.
- **Fairness test:** in Cozy the player never loses a level, and the landmark is always reachable.
- **Texture test:** a fresh first launch with zero WebGL errors or warnings. v1's QA reported "0 console error" while these warnings were there, so warnings now fail the check.
- **Budget test:** every number in section 5, v1 against v2, same frame, on the weak GPU.
- **Look test:** can someone point at the hole, a rival that can be eaten and one that cannot, from one still image? All 5 chapters, light and dark.
- 390x844, 1024x768 and 1440x900, reduced motion, keyboard, focus return.
- Your real device. No agent can do this one.

---

## 10. Risks

| Risk | Handling |
|---|---|
| All of v1 is uncommitted on `main` | Move to `feat/cosmo-gulp` and commit v1 as a checkpoint first, **only with your OK** |
| PR #10 also edits `storage.ts` and `storage.test.ts` | Merge #10 first, then rebase. Neither `main` nor #10 uses save version 18, so v2 keeps 18 with no extra migration |
| Hole draw order behaves differently on iOS | Part of Phase 1. Fallback: stencil buffer |
| Antialiasing costs more than expected on your device | Decided by measurement in Phase 1 |
| A denser city breaks the triangle limit | Trim far detail first, then density at the edges, never the area around the player |

---

## 11. Sign-off

- [x] Hole: section 3, including the two-tone rim
- [x] City and assets: section 4
- [x] Rivals and levels: section 6
- [x] Rival Scramble becomes last hole standing: section 7
- [x] Review stop after one finished stage: section 9
- [x] Team and models: section 8
- [x] Branch and v1 checkpoint commit: section 10
