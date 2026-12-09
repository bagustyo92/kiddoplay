# KiddoPlay

An ad-free, paywall-free, 100% offline-capable **PWA Mini-Game Hub** built for kids under 5 on **iPad & iPhone** — launching with **Snake Journey** (16 handcrafted levels across 4 storybook worlds).

## Highlights
- **Zero ads, zero paywalls, zero dark patterns** — pure static web app with Service Worker offline caching.
- **Non-reader UI** — 3 tap-to-pick animal profiles (Dino, Bunny, Fox) with separate local journeys.
- **Game #1: Snake Journey**
  - Smooth **1-finger 360° Touch/Drag-to-Steer** anywhere on screen + big multi-touch **⚡ Dash** boost button, adapting automatically to iPad Landscape & iPhone Portrait.
  - **Dynamic Snake Level Badges**: every snake shows its Level (`Lv 1`, `Lv 2`, `Lv 5`...) color-coded relative to you — **Green** = chompable prey, **Yellow** = even match, **Red (`!`)** = danger (dodge or cut them off so they explode into candy treats!).
  - **Juicy Chomp & Gulp Animations**: auto wide-open hungry mouths, pull-in swallow animations, traveling belly bulges, happy `^ ^` eyes, panicked sweating prey, floating popups, and subtle screen micro-shake.
  - **Endless High-Score per Stage + 3 Hearts**: 8 themed arenas across 4 worlds (*Sunny Meadow → Berry Beach → Candy Jungle → Starry Space*) with live Top-3 leaderboard, #1 King Crown, non-stop 1–3 star unlock milestones, and arena events (Candy Rain, Mega Piñata, Power Bonus).
  - **Unlockable Outfits**: 6 snake color palettes & 6 hats in a 1-tap picture wardrobe.
- **Game #8: Pixel Pals**
  - **Color-by-Number Pixel Art**: 36 handcrafted pictures across 6 worlds (*Sunny Farm → Ocean Splash → Jungle Friends → Candy Land → Snowy Fun → Space Adventure*), scaling smoothly from `8×8` to `20×24` with zero zoom/pan needed.
  - **Non-Reader Friendly**: color-tinted numbers (`Hint Tint` toggle in Parent Gate), tap + drag sweep painting, selected-color highlighting, circular swatch progress rings, auto-idle hints & Magnifier helper.
  - **6 Varied Twists + 4 Power-Ups**: Classic, Sparkle Hunt, Mystery Picture, Mirror, Layer Reveal, Gradient, and Boss stages — plus combo-earned Bucket, Row Roller, Paint Bomb, and Rainbow Burst.
  - **Comes-Alive Celebrations & Meta**: finished art animates to life with confetti, pixel fireworks, melodic xylophone painting SFX, 6 chiptune world music loops, an interactive Pixel Museum (gold frames for 3⭐), and 6 unlockable Paint Effects.
- **Game #9: Magic Trace**
  - **114 Guided Fine-Motor Tracing Sheets + Free Draw Sandbox**: 6 unlocked-from-start categories (*Pre-Writing Lines & Paths → Uppercase A–Z → Lowercase a–z → Numbers 0–9 → Shapes & Trace-to-Draw → Connect-the-Dots*) plus a **Free Draw** studio.
  - **Zero-Tutorial Magnetic Tracing**: forgiving Magnetic Snap-to-Path corridors (*Toddler Wide* / *Standard* toggle in Parent Gate), Sequential Spotlight per stroke, animated idle hand demo after 3s, and zero negative error sounds.
  - **Magic Paint Reveal & Comes-Alive Rewards**: Shapes, Drawings & Connect-the-Dots unlock a finger-scrub Magic Paint Reveal before animating to life with confetti, tappable pop balloons, and pure procedural Web Audio SFX (no robotic TTS).
  - **Surprise Chests & Living Sticker Album**: every 4 completed sheets opens a 3-tap Surprise Chest unlocking **8 Magic Brushes** & **6 Character Guides** (switchable 1-tap while tracing), plus a **Living Sticker Album** where collected stickers dance & boop on tap.
- **Parent Gate**: corner gear icon protected by a quick math prompt to toggle audio/melody, unlock levels (easy iPad ↔ iPhone sync), or reset a profile.

## Run Locally

Requires Node 22+ and pnpm:

```bash
pnpm install
pnpm dev
```

Open the Network URL printed by Vite (e.g. `http://192.168.x.x:5173`) from your iPad or iPhone on the same Wi-Fi to playtest immediately!

## Tests & Build

```bash
pnpm test
pnpm build
```

## Install Offline on iPad & iPhone (GitHub Pages)

iOS Safari requires HTTPS to cache a PWA offline:
1. Push this repository to GitHub on `main`.
2. In GitHub repo **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Open your `https://<username>.github.io/<repo>/` URL in Safari on your iPad and iPhone.
4. Tap **Share → Add to Home Screen** (it installs full-screen with the KiddoPlay icon and works 100% offline!).
5. Optional tip: Enable iPad **Guided Access** (triple-click the side button) so little fingers stay happily inside KiddoPlay.

## Adding Mini-Game #2, #3...
Create a new folder under `src/games/<your-game>/` exporting a `MiniGameDefinition` and append it to `MINI_GAMES` in `src/core/registry.ts`.
