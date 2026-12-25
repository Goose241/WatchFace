# Climber Midnight Neon + Chiefs Mode (Samsung Galaxy Watch6 Classic)

A custom Wear OS **Watch Face Format (WFF)** watch face replicating the Samsung Galaxy Watch6 Classic **Climber** layout & complications, re-themed in the **`allenhart.com` Midnight Neon** color system — complete with a minimalist anatomical heart counterweight on the second hand and **Auto Chiefs Mode** that matches the Kansas City Chiefs' real game-day uniform!

## Features
- **Exact Climber Layout & Complications:**
  - Carbon-weave dial, 60 outer ticks, and 10 radially-oriented hour numerals (`12, 1, 2, 4, 5, 6, 7, 8, 10, 11`).
  - **12 o'clock:** `POWER` battery arc gauge (`[BATTERY_PERCENT]`, 10 dynamic radial ticks, `▲` pointer).
  - **9 o'clock:** Digital clock (auto 12h/24h to match your watch setting).
  - **3 o'clock:** Split Day (`MON`) + Date (`28`) aperture.
  - **6 o'clock:** Interactive, editable **Steps** complication slot (`STEP_COUNT` by default — tap to open Samsung Health).
  - **Hands:** Skeletonized hollow-channel hour & minute hands + sweeping second hand with a minimalist line-drawing of the `allenhart.com` anatomical heart replacing the circular counterweight.
  - **Always-On Display (AOD):** True `#000000` AMOLED low-power mode (< 12% on-pixel ratio).
- **Bundled Themes (Selectable in Galaxy Wearable -> Customize):**
  1. `Midnight Neon (Auto Chiefs)` *(Default)* — `allenhart.com` Midnight Neon on normal days; auto-switches to the Chiefs' uniform on Chiefs game days.
  2. `Cyan Focus (Auto Chiefs)` — Electric cyan hand/heart/time + cobalt ticks; auto Chiefs on game days.
  3. `Neon Spectrum (Auto Chiefs)` — Bi-chromatic cyan time + hot magenta date box & heart hand; auto Chiefs on game days.
  4. `Chiefs Mode (Next/Last Uni)` — Always shows Chiefs Mode, matching the **next** scheduled uniform (or **last worn** if the next uniform isn't announced yet).
  5. `Midnight Neon (Always Neon)` — Stays Midnight Neon even on Chiefs game days.
- **Live Chiefs Schedule & Uniform Engine (`chiefs-worker`):**
  - Deployed to Cloudflare Workers at `https://chiefs-uniform-api.chiefs-uniform-api.workers.dev/`.
  - Combines the live ESPN KC Chiefs schedule (Central Time — preseason, regular season, and playoffs) with real-time **Gridiron Uniform Database** uniform detection (pixel-classifies jersey & pants directly so it never breaks across seasons).
  - Supports all 4 Chiefs uniform combinations: **Red on White**, **White on Red**, **Red on Red**, and **White on White**.
- **On-Watch `Chiefs Mode` Companion App (`chiefs-provider`):**
  - Runs as a silent Wear OS Complication Data Source (`UPDATE_PERIOD_SECONDS=1800`) feeding the watch face.
  - Open **Chiefs Mode** from your watch's app drawer anytime to view today's status, force an immediate sync, or cycle through live test previews of all 4 Chiefs uniforms on your wrist!

## Install to Galaxy Watch6 Classic (Over Wi-Fi)
Run:
```powershell
.\install-to-watch.ps1
```
This installs both signed APKs from `dist/`:
1. `dist/chiefs-uniform-provider.apk` (`com.allenhart.chiefsdata`)
2. `dist/climber-midnight-neon-watchface.apk` (`com.allenhart.watchface.climber`)

## Project Structure
- `scripts/generate-watch-assets.mjs` — Renders all 23 crisp 450×450 PNG watch face assets (dials, hands, anatomical heart, AOD, preview).
- `scripts/generate-watchface-xml.mjs` — Generates `watchface-wff/res/raw/watchface.xml`.
- `watchface-wff/` — Native Wear OS Watch Face Format (WFF) project.
- `chiefs-provider/` — Lightweight Wear OS Complication Data Source + status/test app.
- `chiefs-worker/` — Live Cloudflare Worker querying ESPN KC schedule + Gridiron Uniform Database.
- `build-all.ps1` — Rebuilds artwork, XML, and both signed APKs into `dist/`.
