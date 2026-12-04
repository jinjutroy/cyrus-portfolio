import { defineConfig } from 'vite';
import { seo } from './src/seo/plugin.js';

// base './' keeps the build host-agnostic (Vercel, Cloudflare Pages, GitHub Pages subpath).
// seo(): crawlable recruiter content, Open Graph and JSON-LD in index.html, plus robots.txt and llms.txt.
export default defineConfig({ base: './', plugins: [seo()], build: { chunkSizeWarningLimit: 800 } });
