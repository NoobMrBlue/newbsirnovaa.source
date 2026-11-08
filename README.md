# NewbSirNovaa — Personal Portfolio

A lightweight, static personal portfolio built with [Astro](https://astro.build/) and plain CSS. The layout follows the original site's vertical menu rail, oversized handwritten name mark, slide-in navigation sheet, and introduction modal.

## Features

- **White background by default**, with a real dark-mode toggle
  - Saves the choice in `localStorage`
  - Also available as a switch inside the menu
- **Centred name artwork** with a soft bottom fade, matching the original wordmark
- **Vertical menu rail** on the left with the original-style menu glyph and rotated “MENU” label
- **Slide-in navigation sheet** with the four requested links:
  1. **Link to activity** → https://links.cachefish.com/
  2. **Mason Mau’s Portfolio** → https://masonmau.com/
  3. **My portfolio** → opens the introduction modal
  4. **My work** → https://www.tiktok.com/@newbsirnova
- **Introduction modal** using the “About me” artwork from the current site, with a link to view it full size and accessible hidden text
- **Footer credit**: “Inspired by Mason Mau” linking to https://masonmau.com/
- **Responsive** layout for phones, tablets, and desktop
- **Accessible dialogs** using native `<dialog>`: focus trapping, Escape to close, backdrop click to close, focus restoration, and background scroll locking
- **Self-hosted fonts** (Handlee + Jost) to avoid third-party font requests
- **No website-builder badges or Netlify branding**

## Project structure

```text
public/
  favicon.svg
  robots.txt
  _headers
  fonts/
    handlee-latin.woff2
    jost-latin.woff2
  images/
    about-me.webp
    about-me-800.webp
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

The modal uses `public/images/about-me.webp` (and a smaller `about-me-800.webp` for phones). Replace those files with your own introduction image, or edit the modal markup in `src/pages/index.astro` to use text instead.

If you replace the image, also update the hidden description (`#about-description`) so screen readers get the same introduction.

### Links and text

All menu destinations and the footer credit are in `src/pages/index.astro`.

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
