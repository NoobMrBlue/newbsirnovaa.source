import { defineConfig } from 'astro/config';

// Static output for Cloudflare Pages deployment.
export default defineConfig({
  site: 'https://newbsirnovaa.com',
  output: 'static',
  // Astro 7 defaults to 'jsx', which strips whitespace between inline
  // elements. Keep the classic behaviour so text spacing doesn't change.
  compressHTML: true,
  // Inline every stylesheet into its page. This removes the hashed
  // /_astro/*.css requests, which Cloudflare can otherwise cache as the
  // SPA 404 fallback during a deploy and serve unstyled for a year.
  build: {
    inlineStylesheets: 'always',
  },
});
