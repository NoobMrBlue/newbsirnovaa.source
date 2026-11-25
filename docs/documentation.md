# NewbSirNovaa Documentation

A static personal site built with [Astro](https://astro.build/), TypeScript and plain CSS. It has two parts: the **portfolio** at `/` and the **Chess.nova** app at `/chess/`.

## Contents

- [Features](#features)
- [Project structure](#project-structure)
- [Local development](#local-development)
- [Customising the portfolio](#customising-the-portfolio)
- [Chess.nova](#chessnova)
- [Deployment](#deployment)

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
  robots.txt
  _headers                Security and caching headers (Cloudflare Pages)
  fonts/                  Handlee and Jost (woff2)
  videos/                 Showcase clips (showcase-01 to 06.mp4)
  chess/
    engine/               Stockfish 19 (WASM) and its licence
    data/                 book.json, puzzles.json
    boards/ pieces/       Board themes and piece sets
    official/             Icons and move-classification badges
    sounds/               Sound packs (default, marble, metal, nature, newspaper, space)
src/
  layouts/BaseLayout.astro
  pages/
    index.astro           Portfolio page
    chess/index.astro     Chess.nova shell (markup only)
  styles/global.css       Portfolio styles
  chess/                  Chess.nova source (TypeScript)
astro.config.mjs
```

## Local development

Requires Node.js 18.17+ (20+ recommended).

```bash
npm install
npm run dev        # dev server at http://localhost:4321
npm run build      # static output in dist/
npm run preview    # serve the built site locally
```

## Customising the portfolio

All of the following live in `src/pages/index.astro` unless noted.

### Showcase videos

Showcase cards come from an array near the top of the file. Each entry has a description, a video path in `public/videos/`, and an optional `rank` that controls ordering:

```js
{ description: 'A get-up animation...', video: '/videos/showcase-01.mp4' },
```

Add a new clip by dropping the file in `public/videos/` and adding an entry.

### Links and text

Menu destinations, the footer credit and the "About me!" dialog text are all written directly in the page markup. Search for the link or text you want to change.

### Theme and colours

Colours, scene opacity and the dark/light themes are defined as CSS variables in `src/styles/global.css`. Change the variables rather than individual rules so everything stays consistent.

### Background

The tree scene (trees and foliage clusters; leaves in Autumn) is generated at build time by the seeded functions at the top of `index.astro`, so it is identical on every build. Tweak a tree's `seed`, `spread`, `lean` or `curl` to change its shape.

To use a photo instead, put it in `public/images/` and replace the generated SVG block with an `<img>`.

## Chess.nova

A chess suite that runs entirely in the browser, with no backend.

- **Route:** `/chess/`, served by `src/pages/chess/index.astro`. That file holds the page markup and imports `src/chess/styles.css`.
- **App code:** `src/chess/`, plain TypeScript with no framework.

| Area | Files |
| --- | --- |
| App entry and state | `app.ts`, `state.ts`, `storage.ts` |
| Rules and evaluation | `chess-rules.ts`, `evaluator.ts` |
| Engine | `engine.ts`, a UCI Web Worker wrapper around Stockfish 19 (`public/chess/engine/`) |
| Views | `ui/` (home, play, puzzles, learn, analysis, archive, nav, modals, board) |
| Content | `data/` (bots, drills, lessons, openings book, puzzles loader, reference) |
| Assets | `pieces.ts`, `icons.ts`, `sound.ts` |

Notes:

- The engine is loaded from `/chess/engine/stockfish-19-lite-single.js`. If you move the engine files, update the path in `engine.ts`.
- Stockfish is GPL-licensed. Keep `public/chess/engine/Copying.txt` alongside it.
- The page title is set in `src/pages/chess/index.astro`.
- Because the chess page is an Astro page (not a file in `public/`), `/chess/` resolves in `npm run dev` as well as in production.

## Deployment

The site uses Astro's static output (see `astro.config.mjs`), so no adapter or server runtime is needed.

Cloudflare Pages settings:

- **Framework preset:** Astro (or None)
- **Build command:** `npm run build`
- **Build output directory:** `dist`

`public/_headers` adds security headers (`nosniff`, strict referrer policy, frame denial, restricted permissions) and long-lived caching for fonts.
