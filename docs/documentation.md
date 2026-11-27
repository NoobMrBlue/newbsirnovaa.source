# NewbSirNovaa Documentation

A static personal site built with [Astro](https://astro.build/), TypeScript and plain CSS. It has two parts: the **portfolio** at `/` and the **Chess.nova** app at `/chess/`.

## Contents

- [Features](#features)
- [Project structure](#project-structure)
- [Local development](#local-development)
- [Customising the portfolio](#customising-the-portfolio)
- [Chess.nova](#chessnova)
- [Deployment](#deployment)
- [License](#license)

## Features

### Portfolio

- Landing page with a centred name wordmark and a generated SVG tree scene (no large background image to download)
- Theme selector in the menu: Default, Autumn (falling leaves) or Midnight, plus a light/dark toggle
- Vertical menu rail with a slide-in navigation sheet
- Showcase section with custom video players and a confetti easter egg
- Creative tools section and an "About me!" dialog
- Theme toggle with the choice saved in `localStorage`
- Native `<dialog>` modals: focus trapping, Escape to close, backdrop click, focus restoration and scroll locking
- Self-hosted fonts (Handlee and Jost), so there are no third-party font requests on the portfolio
- Responsive across phone, tablet and desktop

### Menu links

| Link | Destination |
| --- | --- |
| Mason Mau's Portfolio | https://masonmau.com/ |
| Linkcuration | https://links.cachefish.com/ |
| Chess.Nova | `/chess/` |
| My Github | https://github.com/NoobMrBlue |
| My work | Showcase, Creative tools, and TikTok accounts (NewbSirNova, NoobMrBlue) |

## Project structure

```text
docs/
  documentation.md        This file
  banner.png              README banner (site hero screenshot)
public/                   Served as-is
  favicon.png
  apple-touch-icon.png
  og-image.jpg            Social preview image (1200x630)
  robots.txt              Points crawlers at the sitemap
  sitemap.xml             Static sitemap (update it when adding a page)
  _headers                Security and caching headers (Cloudflare Pages)
  fonts/                  Handlee and Jost (woff2)
    chess/                Rubik and Montserrat for /chess/ (self-hosted)
  videos/                 Showcase clips (showcase-01 to 06.mp4)
    posters/              One still per clip, shown before it loads
  chess/
    engine/               Stockfish 19 (WASM) and its licence
    data/                 book.json, puzzles.json
    boards/ pieces/       Board textures (lossless WebP, glass is PNG) and piece sets
    official/             Icons and move-classification badges
    sounds/               Sound packs (default, marble, metal, nature, newspaper, space)
src/
  layouts/BaseLayout.astro  HTML shell, meta tags, theme restore before paint
  pages/
    index.astro           Portfolio page (just composes the components)
    chess/index.astro     Chess.nova shell (markup only)
  components/             Portfolio sections and dialogs (BackgroundScene,
                          Landing, Showcases, ShowcasePlayer, ToolsSection,
                          MenuRail, ThemeToggle, MenuDialog, AboutDialog,
                          ToolsDialog, VideosDialog, RankBadge, ToolIcon)
  data/
    works.ts              Showcase clips
    tools.ts              Creative tools and their icons
  lib/tree.ts             Seeded tree generator (runs at build time only)
  scripts/                Portfolio behaviour (entry: home.ts): dialogs,
                          theme, menu, players, effects, midnight-rain
  styles/global.css       Portfolio styles
  chess/                  Chess.nova source (TypeScript)
.github/workflows/ci.yml  CI: type check, lint and build on every push and PR
eslint.config.js          ESLint config (JS/TS + Astro)
astro.config.mjs
.node-version             Node version for local dev and Cloudflare builds
LICENSE                   MIT (code only)
NOTICE.md                 What the MIT license does and doesn't cover
```

## Local development

Requires Node.js 22.23.4+ (Astro 7). The version is pinned in `.node-version`, which Cloudflare Pages also reads.

If `npm install` on Windows strips `"libc"` fields from `package-lock.json`, discard that change; it is platform noise. Use `npm ci` for a clean reinstall that leaves the lockfile alone.

```bash
npm install
npm run dev        # dev server at http://localhost:4321
npm run build      # static output in dist/
npm run preview    # serve the built site locally
npm run check      # type check (astro check)
npm run lint       # ESLint (npm run lint:fix to auto-fix)
npm run verify     # check + lint + build, the same steps CI runs
```

GitHub Actions runs `npm ci`, `npm run check`, `npm run lint` and `npm run build` on every push and pull request to `main`.

## Customising the portfolio

The home page is split into components in `src/components/`, content in `src/data/`, and behaviour in `src/scripts/`. Element IDs and class names are what tie the three together (and to `src/styles/global.css`), so keep them when editing markup.

### Showcase videos

Showcase cards come from the `works` array in `src/data/works.ts`. Each entry has a description, a video path in `public/videos/`, and an optional `rank` that controls ordering:

```js
{ description: 'A get-up animation...', video: '/videos/showcase-01.mp4' },
```

Add a new clip by:

1. Dropping the file in `public/videos/`. Put the MP4 index at the front so it starts quickly:
   `ffmpeg -i in.mp4 -c copy -movflags +faststart public/videos/showcase-07.mp4`
2. Adding a poster with the same name in `public/videos/posters/`:
   `ffmpeg -ss 1 -i public/videos/showcase-07.mp4 -frames:v 1 -vf scale=1280:-2 -q:v 4 public/videos/posters/showcase-07.jpg`
3. Adding an entry to the `works` array.

The players pause a clip when it scrolls out of view and only let one play at a time. Gallery clips (`View all`) use `preload="none"`, so they download only when a card is hovered or tapped.

### Links and text

Menu links are in `src/components/MenuDialog.astro`, the About text in `src/components/AboutDialog.astro`, and the landing credit in `src/components/Landing.astro`. Creative tools are the `tools` array in `src/data/tools.ts`.

### Theme and colours

Colours, scene opacity and the dark/light themes are defined as CSS variables in `src/styles/global.css`. Change the variables rather than individual rules so everything stays consistent.

### Background

The tree scene (trees and foliage clusters; leaves in Autumn) is generated at build time by `src/lib/tree.ts`, called from `src/components/BackgroundScene.astro`, so it is identical on every build. Tweak a tree's `seed`, `spread`, `lean` or `curl` to change its shape.

To use a photo instead, put it in `public/` and replace the generated SVG block with an `<img>`. The scene lives in `.tree-scene` / `.tree-scene-art`.

## Chess.nova

A chess suite that runs in the browser. Everything works offline except **online 1v1**, which uses a small hosted Supabase database (see [Online play](#online-play) below).

- **Route:** `/chess/`, served by `src/pages/chess/index.astro`. That file holds the page markup and imports `src/chess/styles.css`.
- **App code:** `src/chess/`, plain TypeScript with no framework.

| Area | Files |
| --- | --- |
| App entry and state | `app.ts`, `state.ts`, `storage.ts` |
| Rules and evaluation | `chess-rules.ts`, `evaluator.ts` |
| Engine | `engine.ts`, a UCI Web Worker wrapper around Stockfish 19 (`public/chess/engine/`) |
| Views | `ui/` (home, play, puzzles, learn, analysis, archive/stats, nav, modals, board) |
| Online play | `online.ts`, `online-config.ts` (see [Online play](#online-play)) |
| Premoves | `ui/premoves.ts` (queue of up to five, ghost pieces, cancel rules) |
| Game-over summary | `ui/game-highlights.ts` (best move types plus the worst mistake) |
| Content | `data/` (bots, drills, lessons, openings book, puzzles loader, reference) |
| Assets | `pieces.ts`, `icons.ts`, `sound.ts` |

Notes:

- The engine is loaded from `/chess/engine/stockfish-19-lite-single.js`. If you move the engine files, update the path in `engine.ts`.
- Stockfish is GPL-licensed. Keep `public/chess/engine/Copying.txt` alongside it.
- The piece sets, boards, sounds and icons come from Chess.com and are not covered by this repository's license (see `NOTICE.md`). The UI text is branded Chess.nova; replacing these assets with openly licensed ones would remove the dependency on Chess.com material.
- The page title is set in `src/pages/chess/index.astro`.
- Layout follows chess.com's board layout: the metrics (`--rail-w`, `--bar-h`, gaps, panel 300–500px) are CSS variables at the top of `src/chess/styles.css`. The board is rounded down to a multiple of 8px so squares are whole pixels. Breakpoints are 60em (stacked mobile layout with a menu drawer below it) and 75em (icon-only rail between the two).
- Because the chess page is an Astro page (not a file in `public/`), `/chess/` resolves in `npm run dev` as well as in production.
- `/chess/` opens on the home dashboard (`ui/home-view.ts`). Add a line to the `WHATS_NEW` array at the top of that file when something ships; it feeds the "What's new" card.
- There is no player profile. Games show "You", and online games use a generated display name (`Brave-Knight-2341`) kept in `sessionStorage`.

### Online play

Two players meet through a private 6-digit room code. One creates a room, the other types the code. There are no accounts and no matchmaking.

- **Backend:** a Supabase project. Browsers talk to it directly with the public publishable key in `src/chess/online-config.ts` (safe to ship; access is limited by row-level security and the database functions, not by the key). To use your own project, create one, run [`online-schema.sql`](online-schema.sql) in its SQL editor, and update the URL and key in `online-config.ts`.
- **Data model:** a `rooms` table (moves as UCI strings, status, result, draw offer, player names) that clients can read, and a `room_seats` table holding each player's secret seat token with no policies, so it is unreachable from the browser. All writes go through `security definer` functions: `create_room`, `join_room`, `make_move`, `end_game` and `draw_action`. They check seats and turn order.
- **Sync:** `online.ts` subscribes to realtime changes on the room and also polls every three seconds as a fallback. `supabase-js` is loaded on demand, so it costs nothing until someone plays online.
- **Seats:** each tab keeps its seat token and name in `sessionStorage`, so a refresh can resume the game. Closing the tab loses the seat.
- **Limits:** untimed, standard chess only. Moves are checked for turn order but not for legality on the server, so a modified browser could cheat. That is fine for games between friends. Rooms older than a day are deleted when someone creates a new one. Free Supabase projects pause after about a week of inactivity.

## Deployment

The site uses Astro's static output (see `astro.config.mjs`), so no adapter or server runtime is needed.

Cloudflare Pages settings:

- **Framework preset:** Astro (or None)
- **Build command:** `npm run build`
- **Build output directory:** `dist`

`public/_headers` adds security headers (`nosniff`, strict referrer policy, frame denial, restricted permissions), a report-only Content-Security-Policy, and caching rules: a year for hashed `/_astro/*` files and fonts, a week for videos and chess assets.

The CSP's `connect-src` allows `https://*.supabase.co` and `wss://*.supabase.co` for online play. If you point `online-config.ts` at a different host, update it too.

These headers only apply on Cloudflare Pages, not in `npm run dev` or `npm run preview`. The CSP is report-only, so it logs violations in the browser console without blocking anything. Once the live site shows no violations, rename the header to `Content-Security-Policy` to enforce it.

## License

Code is MIT ([LICENSE](../LICENSE)). Videos, artwork, photos and branding are all rights reserved, and third-party material belongs to its owners. [NOTICE.md](../NOTICE.md) has the full breakdown.
