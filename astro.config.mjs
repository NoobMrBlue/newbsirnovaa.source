import { defineConfig } from 'astro/config';

// Static output for Cloudflare Pages deployment.
export default defineConfig({
  site: 'https://newbsirnovaa.com',
  output: 'static',
  // Astro 7 defaults to 'jsx', which strips whitespace between inline
  // elements. Keep the classic behaviour so text spacing doesn't change.
  compressHTML: true,
});
