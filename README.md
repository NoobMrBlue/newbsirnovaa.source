<p align="center">
  <img src="docs/banner.png" alt="NewbSirNovaa" width="100%">
</p>

<p align="center">
  <a href="https://newbsirnovaa.com"><img alt="Live site" src="https://img.shields.io/badge/live-newbsirnovaa.com-3b82f6?style=for-the-badge"></a>
  <a href="https://newbsirnovaa.com/aim-trainer/"><img alt="Aim Trainer" src="https://img.shields.io/badge/play-Aim_Trainer-60a5fa?style=for-the-badge"></a>
  <img alt="Astro 7" src="https://img.shields.io/badge/Astro-7-BC52EE?style=for-the-badge&logo=astro&logoColor=white">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
  <a href="LICENSE"><img alt="Code license: MIT" src="https://img.shields.io/badge/code-MIT-3fa34d?style=for-the-badge"></a>
  <img alt="Cloudflare Pages" src="https://img.shields.io/badge/Cloudflare-Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white">
</p>

<p align="center">
  <b>NewbSirNovaa — Computer Science Student, Content Creator.</b><br>
  A plain, bold Nova Blue personal site with hidden interactive themes and a reflex <b>Aim Trainer</b>.
</p>

<p align="center">
  <a href="https://newbsirnovaa.com">Website</a> ·
  <a href="https://newbsirnovaa.com/aim-trainer/">Aim Trainer</a> ·
  <a href="https://www.tiktok.com/@newbsirnova">TikTok (@newbsirnova)</a> ·
  <a href="https://www.tiktok.com/@noobmrblue">TikTok (@noobmrblue)</a> ·
  <a href="https://github.com/NoobMrBlue">GitHub</a>
</p>

## What's on the site

### Homepage (`/`) — Nova Blue

A single-screen (`100svh`), zero-clutter portfolio built around bold typography (`Mona Sans` + `JetBrains Mono`) on a dark obsidian canvas (`#05070b`) with Nova Blue (`#3b82f6`) accents.

- **Interactive symbol grid**: Full-viewport monospace ASCII matrix (`24×14` on desktop, `12×14` on mobile) that swaps symbols every 200ms with hover highlights — automatically paused in background tabs and under `prefers-reduced-motion`.
- **Collapsible Quick Links drawer**: A compact top chevron toggle opens the site links without cluttering the viewport — TikTok (`@newbsirnova` for Animating, `@noobmrblue` for Videos), GitHub (`NoobMrBlue`), **SafeChess**, **Aim Trainer**, **LinkCuration**, and **masonmau.com**.
- **Editable hero title & 2 hidden themes**: The `NewbSirNovaa.` headline is directly editable (`contenteditable`):
  - Type **`Chandol`** to switch into a plum-black and amber palette (`CHD` badge, musical-note background symbols) with an inline audio player for *"Check Up"* by **chandol** (animated equalizer bars, volume slider, YouTube Music & Spotify links).
  - Type **`MasonMau`** to switch into a light warm-paper and blue palette (`M·M` badge, box-drawing background symbols) with an appreciation card for [Mason Mau](https://masonmau.com/).
- **Custom cursors & minimal footer**: Theme-aware rounded SVG cursors on fine-pointer devices and a clean bottom bar linking straight to SafeChess, Aim Trainer, and Mason Mau.

### Aim Trainer (`/aim-trainer/`)

A mobile-friendly reflex trainer styled in the same Nova Blue design system.

- **3 modes & 3 difficulties**: `Timed` (15s / 30s / 60s), `Sprint` (20 / 30 / 50 targets), and `Shrink` (shrinking targets that break your streak if they escape), each playable on `Easy`, `Normal`, or `Hard`.
- **Scoring & feedback**: Speed-scaled points (`+100–200` per hit, `−50` per miss), `x1` → `x5` combo multiplier tiers, synthesized Web Audio cues, mobile haptic feedback, `Space` / `Esc` shortcuts, a color-coded hit-speed log, and copyable run summaries.
- **History & achievements**: 20-week activity contribution heatmap, local run history & personal bests in `localStorage`, and **9 unlockable achievements**.

### Chess.nova (`/chess/`, retired)

Chess.nova has been **permanently shut down**. `/chess/` is now a notice page with floating SafeChess pieces that sends visitors to [safechess.co.uk](https://safechess.co.uk) for official and school approved chess.

## Tech stack

- **Framework**: [Astro 7](https://astro.build/) (`output: 'static'`, `build.inlineStylesheets: 'always'`)
- **Language & styling**: Strict TypeScript, plain CSS, zero UI frameworks
- **Fonts**: `Mona Sans` & `JetBrains Mono` on `/` and `/aim-trainer/`
- **Hosting & CI**: Deployed on **Cloudflare Pages** (security & cache headers in `public/_headers`); type checking, ESLint, and builds run via GitHub Actions

## Quick start

Requires **Node.js 22.23.4+** (pinned in `.node-version`).

```bash
npm install
npm run dev      # http://localhost:4321
```

```bash
npm run build    # static output in dist/
npm run preview  # serve dist/ locally
npm run check    # astro check (TypeScript + Astro diagnostics)
npm run lint     # ESLint (JS/TS + Astro)
npm run verify   # check + lint + build (matches CI)
```

## Documentation

- [docs/documentation.md](docs/documentation.md) — full architecture, homepage & Aim Trainer customisation, the Chess.nova shutdown notice, and deployment notes.

## License

- **Source code** is under the [MIT License](LICENSE).
- **NewbSirNovaa branding, media, and personal content** are all rights reserved.
- **Third-party material** (audio, fonts, SafeChess branding and brand icons) belongs to its respective owners.

See [NOTICE.md](NOTICE.md) for the complete breakdown.

## Credits

- Collaboration and design inspiration by [Mason Mau](https://masonmau.com/).

---

<p align="center">Copyright © 2026 NewbSirNovaa. Branding and personal media are all rights reserved.<br>Code released under the <a href="LICENSE">MIT License</a>. Third-party material belongs to its owners (see <a href="NOTICE.md">NOTICE.md</a>).</p>
