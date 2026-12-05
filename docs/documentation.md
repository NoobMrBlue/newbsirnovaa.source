# NewbSirNovaa Documentation

Technical reference for **[newbsirnovaa.com](https://newbsirnovaa.com)** — a static personal site built with [Astro 7](https://astro.build/), strict TypeScript and plain CSS. It ships three pages:

1. **Homepage (`/`)** — a minimal, bold **Nova Blue** identity stage with an interactive symbol grid, collapsible Quick Links drawer, and two editable-title easter eggs.
2. **Aim Trainer (`/aim-trainer/`)** — a mobile-friendly reflex trainer styled in the Nova Blue design system.
3. **Chess.nova (`/chess/`)** — a full browser chess suite powered by Stockfish 19 (WASM) with Supabase-backed 6-digit-code online play.

## Contents

- [Homepage](#homepage)
- [Aim Trainer](#aim-trainer)
- [Chess.nova](#chessnova)
- [Project structure](#project-structure)
- [Local development](#local-development)
- [Customising the site](#customising-the-site)
- [Deployment](#deployment)
- [License](#license)

## Homepage

Served by `src/pages/index.astro` at `/`, composing `src/components/SymbolBackground.astro` and `src/components/QuickLinksBar.astro`.

### Design & layout

- **Single-screen layout**: `.page-shell` spans `min-height: 100svh` with three regions — the collapsed top Quick Links drawer, the centred hero stage, and a minimal bottom footer (`© 2026 NewbSirNovaa`, `Chess.nova`, `Aim Trainer`, `Thanks to Mason Mau`).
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
| `Chess.nova` | `Play` | `/chess/` |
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

## Chess.nova

A browser chess suite built in collaboration with [Mason Mau](https://masonmau.com/). Everything runs offline in the browser except **online 1v1**, which talks to a hosted Supabase project (see [Online play](#online-play)).

- **Route:** `/chess/`, served by `src/pages/chess/index.astro` (page markup, fonts/CSS imports, title/favicon and modals).
- **Source:** `src/chess/`, plain TypeScript with no UI framework.

### Capabilities

- **Home dashboard (`home`)**: Landing view for `/chess/` featuring a re-rollable session display name, quick **Play Online** / 6-digit code join form, "What's new" feed, stat summary tiles, mode launch cards and recent games.
- **Play**: Online 1v1 by room code, 18 Stockfish bot personalities across 6 tiers (250–3200 Elo plus adaptive bot), Play Coach (live advice & retry), local 1v1 Pass & Play with clocks, and 6 variants (Standard, Chess960, King of the Hill, 3-Check, Fog of War with pass-device curtain, and Odds).
- **Puzzles**: 600 rated Lichess puzzles, Daily Puzzle (with streaks and 5 hearts), Puzzle Rush (3m, 5m and Survival), Custom Puzzles (filter by theme, rating band or missed sets), and 20 Solo Chess capture-chain levels.
- **Learn**: 15 interactive courses, Openings directory (3,726 ECO opening lines / 7,672 EPDs), and Rules & searchable chess glossary.
- **Train & Analyze**: MultiPV Stockfish Analysis Board (1–3 lines, threat/best arrows, opening explorer), Game Review (CAPS accuracy, evaluation graph, move classifications, key moments & retry), Board Editor (FEN/PGN import & export), 20 Practice & Endgame drills, and a 30-second Vision Trainer.
- **Archive & Stats**: Filterable local Game Archive (with PGN download and one-click Review/Analysis) and redesigned Stats page (win/draw/loss donut ring, recent 10-game form, lesson/drill/solo progress bars, puzzle accuracy, most played openings, JSON backup export and two-click reset).
- **Customisation**: 10 piece sets, 10 board textures, 6 sound packs, coordinate display, animation speed, move confirmation, premoves, Focus Mode (`Z`) and keyboard shortcuts (`←/→`, `↑/↓`, `F`, `Z`, `H`, `Esc`).

### Architecture

| Area | Files |
| --- | --- |
| Entry, state & persistence | `app.ts`, `state.ts`, `storage.ts`, `types.ts` |
| Rules, evaluation & helpers | `chess-rules.ts`, `evaluator.ts`, `openings.ts`, `puzzles.ts` |
| Engine | `engine.ts` — UCI Web Worker wrapper around Stockfish 19 (`public/chess/engine/`) |
| Views | `ui/home-view.ts`, `ui/play-view.ts`, `ui/puzzles-view.ts`, `ui/learn-view.ts`, `ui/analysis-view.ts`, `ui/archive-view.ts` (Archive & Stats), `ui/board.ts`, `ui/nav.ts`, `ui/modals.ts` |
| Online play | `online.ts`, `online-config.ts` (see [Online play](#online-play)) |
| Premoves | `ui/premoves.ts` (queue of up to 5 premoves, ghost pieces, right-click cancel) |
| Post-game highlights | `ui/game-highlights.ts` (best move types plus worst mistake on the game-over card) |
| Data | `data/bots.ts`, `data/drills.ts`, `data/lessons.ts`, `data/openings-book.ts`, `data/puzzles-loader.ts`, `data/reference.ts`, `data/solo-chess.ts` |
| Assets & styling | `pieces.ts`, `icons.ts`, `sound.ts`, `fonts.css`, `styles.css` |

### Implementation notes

- **Engine path & licence**: Stockfish loads from `/chess/engine/stockfish-19-lite-single.js`. If moved, update `engine.ts`. Stockfish is GPLv3 — keep `public/chess/engine/Copying.txt` alongside it.
- **Third-party assets**: Piece sets, board textures, sounds and UI badges originate from Chess.com and are excluded from this repo's MIT licence (see [NOTICE.md](../NOTICE.md)). Replacing them with openly licensed packs removes that dependency.
- **Tab title, favicon & launch modal**: The `/chess/` page title, `/chess-favicon.png` icon and SafeChess launch modal (`#safechess-launch-modal`) are defined in `src/pages/chess/index.astro`.
- **Layout**: Follows chess.com's board geometry using CSS variables at the top of `src/chess/styles.css` (`--rail-w`, `--bar-h`, gaps, 300–500px panel). The board rounds down to a multiple of 8px so every square lands on whole pixels. Responsive breakpoints are `60em` (stacked mobile layout with hamburger drawer) and `75em` (icon-only rail).
- **Home feed**: Update `UPDATED_ON` and `WHATS_NEW` at the top of `src/chess/ui/home-view.ts` when shipping new chess features.
- **No accounts or profiles**: Local games label the player "You"; online games assign a generated display name (e.g. `Brave-Knight-2341`, re-rollable from the home banner) kept in `sessionStorage`.

### Online play

Two players connect with a private 6-digit room code — one creates a room, the other enters the code. There are no accounts and no public matchmaking.

- **Backend**: Supabase project configured in `src/chess/online-config.ts`. The publishable key is safe to ship in client code because access is controlled by Row Level Security and Postgres `security definer` functions. To point at your own Supabase project, run [`online-schema.sql`](online-schema.sql) in the SQL editor and update `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in `src/chess/online-config.ts`.
- **Schema**: `public.rooms` (moves as UCI array, status, result, draw offer, player names) is readable so clients can subscribe; `public.room_seats` stores secret UUID seat tokens with RLS enabled and no select policies, so browsers cannot read it. All mutations happen through `create_room`, `join_room`, `make_move`, `end_game` and `draw_action`, which validate seat tokens and turn order.
- **Sync**: `online.ts` subscribes via Supabase Realtime and falls back to polling every 3 seconds. `@supabase/supabase-js` is dynamically imported on demand so offline users pay zero bundle cost.
- **Session seats**: Each tab stores its seat token and generated name in `sessionStorage`, allowing page refreshes to resume an active game; closing the tab relinquishes the seat.
- **Scope & cleanup**: Untimed standard chess. The server enforces seat ownership and turn order (not full move legality), which suits casual games with friends. Rooms older than 24 hours are purged whenever a new room is created. Free-tier Supabase projects pause after ~7 days of inactivity.

## Project structure

```text
docs/
  documentation.md          This file
  banner.png                Clean Nova Blue README banner (1376x460)
  online-schema.sql         Supabase schema & RLS functions for Chess.nova online play
public/                     Served as-is
  favicon.png               Site favicon
  apple-touch-icon.png      iOS home-screen icon
  aim-trainer-icon.svg      Icon used for Aim Trainer in the Quick Links bar
  chess-favicon.png         Tab favicon for /chess/
  audio/check-up.mp3        Audio track for the Chandol homepage easter egg
  robots.txt                Points crawlers at the sitemap
  sitemap.xml               Static sitemap (/, /aim-trainer/, /chess/)
  _headers                  Security, CSP and caching headers (Cloudflare Pages)
  fonts/chess/              Self-hosted Rubik and Montserrat (woff2) for /chess/
  chess/
    engine/                 Stockfish 19 (WASM) and its GPLv3 licence (Copying.txt)
    data/                   book.json (3,726 ECO lines / 7,672 EPDs), puzzles.json (600 puzzles)
    boards/ pieces/         10 board textures (lossless WebP, glass is PNG) & 10 piece sets
    official/               Icons and move-classification badges
    sounds/                 6 sound packs (default, marble, metal, nature, newspaper, space)
  videos/ media/            Retained media & legacy assets (not linked on the active homepage)
src/
  pages/
    index.astro             Nova Blue homepage (hero, editable title easter eggs, footer)
    aim-trainer/index.astro Reflex Aim Trainer app
    chess/index.astro       Chess.nova shell (markup, title/favicon, SafeChess launch modal)
  components/
    QuickLinksBar.astro     Top collapsible Quick Links drawer shared by / and /aim-trainer/
    SymbolBackground.astro  Interactive 24x14 ASCII/symbol matrix background
  chess/                    Chess.nova application (plain TypeScript)
    data/                   Bots, drills, lessons, openings book, puzzles loader, reference, solo chess
    ui/                     Home, play, puzzles, learn, analysis, archive/stats,
                            board, nav, modals, premoves, game highlights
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

`public/_headers` configures security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`), a report-only `Content-Security-Policy`, and cache lifetimes: 1 year (`immutable`) for `/_astro/*` and `/fonts/*`, and 1 week for `/audio/*`, `/videos/*` and `/chess/*` assets.

The CSP allows `https://fonts.googleapis.com` / `https://fonts.gstatic.com` for Google Fonts, `https://www.google.com` / `https://*.gstatic.com` for Quick Links favicons, and `https://*.supabase.co` / `wss://*.supabase.co` for online chess. Update it if you change hosts.

Cloudflare Pages headers do not apply in `npm run dev` or `npm run preview`. Once the deployed site reports zero CSP console violations, rename `Content-Security-Policy-Report-Only` to `Content-Security-Policy` to enforce it.

## License

Source code is under the [MIT License](../LICENSE). Branding and personal media are all rights reserved, and third-party material belongs to its respective owners. See [NOTICE.md](../NOTICE.md) for the full breakdown.
