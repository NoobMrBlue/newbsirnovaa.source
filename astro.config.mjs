import { defineConfig } from 'astro/config';

// Static output for Cloudflare Pages deployment.
export default defineConfig({
  site: 'https://newbsirnovaa.com',
  output: 'static',
});
