import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import seoPlugin from './scripts/seo-plugin.mjs';

// https://vitejs.dev/config/
export default defineConfig({
  // seoPlugin builds the <head> tags, structured data, crawler-readable page
  // copy, sitemap.xml, robots.txt and llms.txt from src/data/site.js
  plugins: [react(), seoPlugin()],
});
