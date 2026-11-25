# Licensing notice

This repository mixes three kinds of material, each under different terms.

## 1. Source code: MIT

The website's source code is released under the [MIT License](LICENSE). That covers the Astro pages and layouts, TypeScript, CSS, build configuration, and the Chess.nova application code in `src/`.

## 2. NewbSirNovaa content: all rights reserved

Copyright © 2026 NewbSirNovaa. All rights reserved.

The following are **not** covered by the MIT License and may not be copied, reused, redistributed or modified without written permission:

- The showcase animations and their poster images (`public/videos/`)
- Photos and personal images (`public/about-me.jpg`)
- The NewbSirNovaa name, wordmark and branding, including the favicon, touch icon, social preview image and README banner (`public/favicon.png`, `public/apple-touch-icon.png`, `public/og-image.jpg`, `docs/banner.png`)
- Written personal content, such as the About text and showcase descriptions

## 3. Third-party material: owned by others

These are included under their own terms and are **not** licensed by this repository:

| Material | Location | Owner and terms |
| --- | --- | --- |
| Piece sets, board textures, sound effects, logo and UI icons | `public/chess/pieces/`, `public/chess/boards/`, `public/chess/sounds/`, `public/chess/official/` | Chess.com. Property of Chess.com, sourced via community GitHub collections (see the credits dialog on `/chess/`). Not licensed for reuse here. |
| Stockfish 19 chess engine (WebAssembly build) | `public/chess/engine/` | The Stockfish developers, GPLv3. See `public/chess/engine/Copying.txt`. Source: <https://github.com/official-stockfish/Stockfish> and <https://github.com/nmrugg/stockfish.js>. |
| Puzzle and opening data | `public/chess/data/` | Lichess (lichess.org), CC0 1.0. |
| Handlee and Jost fonts | `public/fonts/` | Their designers, SIL Open Font License 1.1. |
| Rubik and Montserrat fonts | Loaded from Google Fonts on `/chess/` | Their designers, SIL Open Font License 1.1. |
| Tool logos (Eclipse Animator, OBS, CapCut, Picsart, Canva, Roblox Studio) | `src/pages/index.astro` | Trademarks of their respective owners, used only to identify the tools. |

If you are an owner of any third-party material here and want it changed or removed, please open an issue.
