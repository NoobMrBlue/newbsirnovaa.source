# NewbSirNovaa — Personal Portfolio

A lightweight, static personal portfolio built with [Astro](https://astro.build/) and plain CSS. The layout follows the original site's vertical menu rail, oversized handwritten name mark, slide-in navigation sheet, and introduction modal.

## Features

- **White background by default**, with a real dark-mode toggle
  - Saves the choice in `localStorage`
  - Also available as a switch inside the menu
- **Centred name artwork** with a soft bottom fade, matching the original wordmark
- **Vertical menu rail** on the left with the original-style menu glyph and rotated “MENU” label
- **Slide-in navigation sheet** with the four requested links:
  1. **Linkcuration** → https://links.cachefish.com/
  2. **Mason Mau’s Portfolio** → https://masonmau.com/
  3. **My work** → https://www.tiktok.com/@newbsirnova
  4. **About me!** → opens the introduction modal
- **Gradient wave backdrop** inside the menu, in soft grey and light blue
- **Photo favicon** generated from the supplied hooded portrait, with a matching Apple touch icon
- **Introduction modal** styled with the same winter scene as the main page, with the intro text set over it
- **Scrollable layout** with a “My work” section below the hero, using placeholder cards ready for real projects
- **Recreated winter background**: pale sky, bare snow-dusted trees, and faint diagonal blue waves, kept behind the text at low opacity
- **Custom rounded scrollbar** that matches light and dark mode
- **Footer credit**: “Thanks to Mason Mau” linking to https://masonmau.com/
- **Responsive** layout for phones, tablets, and desktop
- **Accessible dialogs** using native `<dialog>`: focus trapping, Escape to close, backdrop click to close, focus restoration, and background scroll locking
- **Self-hosted fonts** (Handlee + Jost) to avoid third-party font requests
- **No website-builder badges or Netlify branding**

## Project structure

```text
public/
  favicon.png
  apple-touch-icon.png
  robots.txt
  _headers
  fonts/
    handlee-latin.woff2
    jost-latin.woff2
src/
  layouts/BaseLayout.astro
  pages/index.astro
  styles/global.css
astro.config.mjs
```

## Customise

### Name image

The name is currently an inline SVG wordmark so it can fade and adapt to light/dark mode. It is centred in `src/pages/index.astro`:

```html
<svg class="name-image" ...>...</svg>
```

To use the custom image you attach, replace that `<svg>` block with:

```html
<img
  class="name-image"
  src="/name-image.png"
  alt="NewbSirNovaa"
  width="1400"
  height="360"
  decoding="async"
  fetchpriority="high"
/>
```

Put the file in `public/` (for example `public/name-image.png`). The `.name-image` CSS handles the responsive sizing for you.

> If your image has fixed colours, check how it looks in dark mode. For a monochrome image you can add a dark-mode filter, or provide two images and swap them with the theme.

### Introduction modal

The “About me!” modal shows the intro text over the same winter tree scene as the main page. Edit the text directly in the `#about-description` paragraph in `src/pages/index.astro`.

The modal reuses the tree symbols (`#tree-a`, `#tree-b`, `#tree-c`) generated for the background, so it stays consistent without extra assets. The eyebrow above the title can be changed too.

### Links and text

All menu destinations and the footer credit are in `src/pages/index.astro`.

### Background

The winter scene is generated as lightweight SVG at build time, so there is no large image to download. Its colours and opacity live in `src/styles/global.css`:

```css
:root {
  --sky-top: #f7f8f9;
  --sky-bottom: #e8ebee;
  --tree: #656b72;
  --scene-opacity: 0.48; /* raise or lower the whole tree line */
  --wave-a: #a9c8e8;
  --wave-b: #c6d8ea;
}
```

To use a real photo instead, drop it into `public/images/` and replace the `<svg class="winter-art">` block in `src/pages/index.astro` with:

```html
<img class="winter-art" src="/images/winter.jpg" alt="" />
```

Keep `.winter-art { opacity: var(--scene-opacity) }` so it stays behind the text. A wide landscape image works best.

### My work section

The placeholder cards come from the `works` array at the top of `src/pages/index.astro`:

```js
const works = [
  { title: 'Coming soon', description: 'A new project will be showcased here.' },
];
```

Replace the entries with your real projects, then update the card markup if you want images, links, or tags. Add `href` values when the projects are live.

## Local development

Requires Node.js 18.17+ (Node 20+ recommended).

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

The static output is generated in `dist/`.

## Deploy to Cloudflare Pages

1. Push the repository to GitHub or GitLab, or connect the project directly in Cloudflare.
2. Create a Cloudflare Pages project.
3. Use these settings:
   - **Framework preset:** Astro (or None)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Deploy.

The site uses Astro's static output, so no Cloudflare adapter or server runtime is required. `public/_headers` adds basic security and asset-caching headers.
