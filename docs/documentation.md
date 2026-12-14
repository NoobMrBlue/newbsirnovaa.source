# NewbSirNovaa Documentation

Technical reference for **[newbsirnovaa.com](https://newbsirnovaa.com)** — a static personal site built with [Astro 7](https://astro.build/), strict TypeScript and plain CSS. It ships three pages:

1. **Homepage (`/`)** — a minimal, bold **Nova Blue** identity stage with an interactive symbol grid, collapsible Quick Links drawer, and two editable-title easter eggs.
2. **Aim Trainer (`/aim-trainer/`)** — a mobile-friendly reflex trainer styled in the Nova Blue design system.
3. **Shutdown notice (`/chess/`)** — Chess.nova is permanently shut down; the page points visitors to SafeChess (<https://safechess.co.uk>).

## Contents

- [Homepage](#homepage)
- [Aim Trainer](#aim-trainer)
- [Chess.nova shutdown notice](#chessnova-shutdown-notice)
- [Project structure](#project-structure)
- [Local development](#local-development)
- [Customising the site](#customising-the-site)
- [Deployment](#deployment)
- [License](#license)

## Homepage

Served by `src/pages/index.astro` at `/`, composing `src/components/SymbolBackground.astro` and `src/components/QuickLinksBar.astro`.

### Design & layout

- **Single-screen layout**: `.page-shell` spans `min-height: 100svh` with three regions — the collapsed top Quick Links drawer, the centred hero stage, and a minimal bottom footer (`© 2026 NewbSirNovaa`, `SafeChess`, `Aim Trainer`, `Thanks to Mason Mau`).
- **Nova Blue palette (`data-theme="nova"`)**: Canvas `#05070b`, surface `#0b1018`, overlay `#121925`, border `#1d2636`, foreground `#eef2f7`, muted `#8b95a5`, accent `#3b82f6` / `#60a5fa`.
- **Typography**: `Mona Sans` (400–800; hero `<h1>` at weight `800`, tight `-0.045em` tracking) and `JetBrains Mono` (400–700) for the `NSN` monogram pill, subtitle (`Computer Science Student, Content Creator`), quick-links metadata/tags, and background symbols.
- **Interactive symbol background (`SymbolBackground.astro`)**: Fixed `24×14` grid (336 cells on desktop; `12×14` below `768px`) with `contain: strict`. Swaps symbols every `200ms`, highlights hovered cells (`scale(1.22)`), pauses when the tab is hidden (`visibilitychange`), and stays static under `prefers-reduced-motion`.
- **Custom cursors**: Theme-specific rounded SVG arrow cursors applied on `@media (pointer: fine)` devices.

### Quick Links drawer (`QuickLinksBar.astro`)

A compact top chevron button (`#quickLinksToggle`) expands `#quickLinksBar` with Escape and outside-click dismissal, tab-index management, and favicon fallback SVGs.

| Label | Tag | Destination |
| --- | --- | --- |
| `TikTok · @newbsirnova` | `Animating` | <https://www.tiktok.com/@newbsirnova> |
| `TikTok · @noobmrblue` | `Videos` | <https://www.tiktok.com/@noobmrblue> |
| `GitHub · NoobMrBlue` | `Code` | <https://github.com/NoobMrBlue> |
| `SafeChess` | `Chess` | <https://safechess.co.uk> |
| `What happened to Chess.nova?` | `Notice` | `/chess/` |
| `Aim Trainer` | `Play` | `/aim-trainer/` |
| `LinkCuration` | `Links` | <https://links.cachefish.com/> |
| `masonmau.com` | `Friend` | <https://masonmau.com/> |

### Hidden title easter eggs

The `NewbSirNovaa` span (`#nameField`) inside the hero `<h1>` is `contenteditable="true"`. Editing it dispatches `theme-mode-change` (which also updates the symbol grid pool) and switches the entire page theme:

| Input | `data-theme` | Badge | Palette & symbol pool | Interactive card |
| --- | --- | --- | --- | --- |
| `NewbSirNovaa` | `nova` | `NSN` | Obsidian `#05070b` / Nova Blue `#3b82f6`; ASCII code symbols | Default view |
| `Chandol` | `chandol` | `CHD` | Plum-black `#0b090d` / warm amber `#e09f67`; musical notes (`♪`, `♫`, `♩`, `♬`, …) | Inline audio player for *"Check Up"* by **chandol** (`/audio/check-up.mp3`) with equalizer bars, volume slider, YT Music & Spotify links, and `reset` |
| `MasonMau` | `mason` | `M·M` | Warm paper `#f7f6f2` / ink `#171715` / blue `#1f6fe5`; box-drawing corners (`┌`, `┐`, `└`, `┘`, …) | Appreciation card thanking [Mason Mau](https://masonmau.com/) with link & `reset` |

## Aim Trainer

Served by `src/pages/aim-trainer/index.astro` at `/aim-trainer/`, sharing `SymbolBackground.astro` and `QuickLinksBar.astro` (with the `Press Space to start a run` hint).

- **Modes**:
  - **Timed** (`15s` / `30s` / `60s`) — hit as many dots as possible before time runs out.
  - **Sprint** (`20` / `30` / `50` targets) — clear all targets as fast as possible; lowest time wins.
  - **Shrink** (`15s` / `30s` / `60s`) — targets shrink and disappear; letting one escape counts as a miss and resets your streak.
- **Difficulties**: `Easy` (`60px` / `1900ms`), `Normal` (`44px` / `1350ms`), `Hard` (`30px` / `950ms`).
- **Scoring & combos**: `+100–200` speed-scaled base points per hit multiplied by `x1`–`x5` (unlocked at streaks `0`, `5`, `10`, `20`, `35`); `−50` and streak reset per miss/escape.
- **Feedback & controls**: Synthesized Web Audio beeps (toggleable), vibration haptics on supported devices, `Space` to start, `Esc` to stop, color-coded hit-speed log, and one-click "Copy result" text.
- **Persistence (`localStorage`)**: Saves preferences (`aim-settings`), up to 500 runs (`aim-history`), personal bests per mode/difficulty/length (`aim-bests`), and 9 achievements (`aim-ach`: *First hit*, *On a roll*, *Max multiplier*, *Quickdraw*, *Flawless*, *Hard mode*, *Speedrunner*, *Marathon*, *Contributor*). The History tab renders a 20-week activity contribution heatmap.

## Chess.nova shutdown notice

Chess.nova has been **permanently shut down**. Its application code, Stockfish engine, puzzle and opening data, Chess.com-sourced assets and the Supabase backend for online play have all been removed.

- **Route:** `/chess/`, served by `src/pages/chess/index.astro`. It is a single self-contained page (inline CSS and script, `noindex`) with the message *"Chess.nova is permanently shut down. For official and school approved chess, visit safechess.co.uk"*.
- **Visuals:** Light layout in SafeChess's own palette and fonts (`#1f5fad` blue, `#10243d` midnight, `#e8eff8` squares; Bricolage Grotesque and Hanken Grotesk in `public/fonts/safechess/`). The SafeChess banner and icon sit beside the text, and 12 SafeChess piece SVGs (`public/chess/safechess/pieces/`) float over a slowly drifting board, placed so they never cover the text or banner. Pieces drift with the pointer and give way gently when it passes. All motion is off under `prefers-reduced-motion`.
- **More details:** The "More details" button opens a native `<dialog>` (`#letter`) holding a short letter from the SafeChess founders explaining why Chess.nova closed. It closes with Esc, the close button or a click outside. Edit the text in `src/pages/chess/index.astro`.
- **Links:** The homepage footer, Aim Trainer footer, menu and Quick Links drawer point straight to <https://safechess.co.uk>.

## Project structure

```text
docs/
  documentation.md          This file
  banner.png                Clean Nova Blue README banner (1376x460)
public/                     Served as-is
  favicon.png               Site favicon
  apple-touch-icon.png      iOS home-screen icon
  aim-trainer-icon.svg      Icon used for Aim Trainer in the Quick Links bar
  audio/check-up.mp3        Audio track for the Chandol homepage easter egg
  robots.txt                Points crawlers at the sitemap
  sitemap.xml               Static sitemap (/, /aim-trainer/)
  _headers                  Security, CSP and caching headers (Cloudflare Pages)
  chess/safechess/          SafeChess banner, icon and piece SVGs for the /chess/ notice
  videos/ media/            Retained media & legacy assets (not linked on the active homepage)
src/
  pages/
    index.astro             Nova Blue homepage (hero, editable title easter eggs, footer)
    aim-trainer/index.astro Reflex Aim Trainer app
    chess/index.astro       Chess.nova shutdown notice (SafeChess banner and floating pieces)
  components/
    QuickLinksBar.astro     Top collapsible Quick Links drawer shared by / and /aim-trainer/
    SymbolBackground.astro  Interactive 24x14 ASCII/symbol matrix background
.github/workflows/ci.yml    CI: type check, lint and build on every push and PR to main
astro.config.mjs            Astro static site config (inlineStylesheets: 'always')
eslint.config.js            ESLint config (JS/TS + Astro)
tsconfig.json               TypeScript config (extends astro/tsconfigs/strict)
package.json                Scripts & dependencies
.node-version               Node version for local dev, CI and Cloudflare Pages
LICENSE                     MIT (source code only)
NOTICE.md                   Breakdown of MIT code, reserved content and third-party assets
```

> **Note on retained legacy files:** Components, scripts, data and media from the previous tree-background portfolio iteration (`src/layouts/BaseLayout.astro`, `src/lib/tree.ts`, `src/data/`, `src/scripts/`, `src/styles/global.css`, older components in `src/components/`, and `public/videos/`, `public/media/`, `public/about-me.jpg`, `public/og-image.jpg`, `public/fonts/handlee-latin.woff2`, `public/fonts/jost-latin.woff2`) remain in the repository for archival reference but are no longer rendered on `/`.

## Local development

Requires **Node.js 22.23.4+** (Astro 7). The version is pinned in `.node-version`, which GitHub Actions and Cloudflare Pages also read.

If `npm install` on Windows strips `"libc"` fields from `package-lock.json`, discard that change; it is platform noise. Use `npm ci` for a clean reinstall that leaves the lockfile alone.

```bash
npm install
npm run dev        # dev server at http://localhost:4321
npm run build      # static output in dist/
npm run preview    # serve dist/ locally
npm run check      # type check (astro check)
npm run lint       # ESLint (npm run lint:fix to auto-fix)
npm run verify     # check + lint + build (matches CI)
```

GitHub Actions runs `npm ci`, `npm run check`, `npm run lint` and `npm run build` on every push and pull request to `main`.

## Customising the site

### Quick Links bar

Edit the `quickLinks` array at the top of `src/components/QuickLinksBar.astro`. External items automatically resolve favicons from Google's favicon service with an inline globe SVG fallback; internal links can specify a custom `icon` path in `public/`.

### Homepage identity, themes & easter eggs

All homepage styles, theme tokens (`:root`, `html[data-theme="chandol"]`, `html[data-theme="mason"]`), custom cursors, and editable-title handlers live in `src/pages/index.astro`.

- Edit the default hero title, badge (`NSN`), subtitle or footer links in the markup section.
- Adjust theme palettes via the CSS custom properties (`--canvas`, `--surface`, `--overlay`, `--border`, `--fg`, `--muted`, `--accent`, `--accent-hi`).
- Add or modify secret title triggers inside `applyMode()` and `checkName()` in the inline `<script>`.

### Symbol background

`src/components/SymbolBackground.astro` defines the symbol pools (`CODE_SET`, `CHANDOL_SET`, `MASON_SET`), cell count (`336` = `24×14`), accent density, and the `200ms` swap interval.

### Aim Trainer

Modes (`MODES`), difficulties (`DIFF`), combo multiplier thresholds (`TIERS`), and achievements (`ACH`) are all declared at the top of the inline `<script>` in `src/pages/aim-trainer/index.astro`.

## Deployment

`astro.config.mjs` sets `output: 'static'` and `build.inlineStylesheets: 'always'`. Inlining stylesheets removes separate hashed `/_astro/*.css` requests so Cloudflare Pages deploys cannot serve a cached 404 fallback stylesheet.

Cloudflare Pages settings:

- **Framework preset:** Astro (or None)
- **Build command:** `npm run build`
- **Build output directory:** `dist`

`public/_headers` configures security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`), a report-only `Content-Security-Policy`, and cache lifetimes: 1 year (`immutable`) for `/_astro/*` and `/fonts/*`, and 1 week for `/audio/*` and `/videos/*` assets.

The CSP allows `https://fonts.googleapis.com` / `https://fonts.gstatic.com` for Google Fonts, `https://www.google.com` / `https://*.gstatic.com` for Quick Links favicons. Update it if you change hosts.

Cloudflare Pages headers do not apply in `npm run dev` or `npm run preview`. Once the deployed site reports zero CSP console violations, rename `Content-Security-Policy-Report-Only` to `Content-Security-Policy` to enforce it.

## License

Source code is under the [MIT License](../LICENSE). Branding and personal media are all rights reserved, and third-party material belongs to its respective owners. See [NOTICE.md](../NOTICE.md) for the full breakdown.
