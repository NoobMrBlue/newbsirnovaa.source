<p align="center">
  <img src="docs/banner.png" alt="NewbSirNovaa" width="100%">
</p>

<p align="center">
  <a href="https://newbsirnovaa.com"><img alt="Live site" src="https://img.shields.io/badge/live-newbsirnovaa.com-c9742f?style=for-the-badge"></a>
  <img alt="Astro" src="https://img.shields.io/badge/Astro-7-BC52EE?style=for-the-badge&logo=astro&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
  <a href="LICENSE"><img alt="License: MIT code, content reserved" src="https://img.shields.io/badge/code-MIT-3fa34d?style=for-the-badge"></a>
  <img alt="Cloudflare Pages" src="https://img.shields.io/badge/Cloudflare-Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white">
</p>

<p align="center"><b>A personal site: animation showcases, creative tools, and a full chess suite.</b></p>

## Highlights

- 🌲 **Portfolio** with a side menu rail, switchable Default / Autumn / Midnight themes, and showcase video cards
- ♟️ **Chess.nova** at `/chess/`: play bots, solve puzzles, learn openings, and review games, powered by Stockfish in the browser
- 🌐 **Online 1v1** by private 6-digit room code: no accounts, no matchmaking, with premoves and a post-game move summary
- ⚡ **Static and fast**: no server runtime of our own, self-hosted fonts, deployed on Cloudflare Pages (online play talks to a hosted Supabase database from the browser)

## Quick start

Requires Node.js 22.23.4+ (pinned in `.node-version`).

```bash
npm install
npm run dev      # http://localhost:4321
```

```bash
npm run build    # static output in dist/
npm run preview
npm run verify   # type check + lint + build (what CI runs)
```

## Docs

Project structure, customisation, the chess app, and deployment are covered in [docs/documentation.md](docs/documentation.md).

## License

- **Code** is under the [MIT License](LICENSE).
- **Videos, artwork, photos and the NewbSirNovaa branding** are all rights reserved.
- **Third-party material** (the Chess.com-sourced chess assets, Stockfish under GPLv3, Lichess data, and fonts) belongs to its owners.

[NOTICE.md](NOTICE.md) lists exactly what falls under each.

## Credits

Thanks to [Mason Mau](https://masonmau.com/). Chess engine: [Stockfish](https://stockfishchess.org/) (GPLv3, see `public/chess/engine/Copying.txt`).

---

<p align="center">Copyright © 2026 NewbSirNovaa. Videos, artwork and branding are all rights reserved.<br>Code released under the <a href="LICENSE">MIT License</a>. Third-party material belongs to its owners (see <a href="NOTICE.md">NOTICE.md</a>).</p>
