# Licensing notice

This repository mixes three kinds of material, each under different terms.

## 1. Source code: MIT

The website's source code is released under the [MIT License](LICENSE). That covers the Astro pages, components and layouts, TypeScript, CSS, build configuration, Aim Trainer, and the Chess.nova application code in `src/`.

## 2. NewbSirNovaa content: all rights reserved

Copyright © 2026 NewbSirNovaa. All rights reserved.

The following are **not** covered by the MIT License and may not be copied, reused, redistributed or modified without written permission:

- The NewbSirNovaa name, `NSN` monogram, wordmark and branding, including the favicon, touch icon, Aim Trainer icon, social preview image and README banner (`public/favicon.png`, `public/apple-touch-icon.png`, `public/aim-trainer-icon.svg`, `public/og-image.jpg`, `docs/banner.png`)
- Retained personal media, showcase animations, poster images and photos (`public/videos/`, `public/media/`, `public/about-me.jpg`)
- Written personal content and copy

## 3. Third-party material: owned by others

These are included under their own terms and are **not** licensed by this repository:

| Material | Location | Owner and terms |
| --- | --- | --- |
| *"Check Up"* audio track by chandol (EP: *and uh*) | `public/audio/check-up.mp3` | Property of chandol / respective rights holders. Included for the homepage easter egg; not licensed for reuse here. |
| Piece sets, board textures, sound effects, logo and UI icons | `public/chess/pieces/`, `public/chess/boards/`, `public/chess/sounds/`, `public/chess/official/` | Chess.com. Property of Chess.com, sourced via community GitHub collections (see the credits dialog on `/chess/`). Not licensed for reuse here. |
| Stockfish 19 chess engine (WebAssembly build) | `public/chess/engine/` | The Stockfish developers, GPLv3. See `public/chess/engine/Copying.txt`. Source: <https://github.com/official-stockfish/Stockfish> and <https://github.com/nmrugg/stockfish.js>. |
| Puzzle and opening data | `public/chess/data/` | Lichess (lichess.org), CC0 1.0. |
| Mona Sans and JetBrains Mono fonts | Loaded via Google Fonts on `/` and `/aim-trainer/` | Their designers (GitHub / JetBrains), SIL Open Font License 1.1. |
| Rubik and Montserrat fonts | `public/fonts/chess/` | Their designers, SIL Open Font License 1.1. |
| Handlee and Jost fonts (retained legacy assets) | `public/fonts/` | Their designers, SIL Open Font License 1.1. |
| Tool logos (Eclipse Animator, OBS Studio, CapCut, Picsart, Canva, Roblox Studio — retained legacy assets) | `src/data/tools.ts` | Trademarks of their respective owners (OBS, Picsart, Canva and Roblox Studio paths from Simple Icons; CapCut from Wikimedia), used only to identify the tools. |
| `/chess/` tab favicon | `public/chess-favicon.png` | OneNote icon, trademark/property of Microsoft, not licensed by this repository. |

If you are an owner of any third-party material here and want it changed or removed, please open an issue.
