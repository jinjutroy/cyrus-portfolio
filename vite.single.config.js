import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { seo } from './src/seo/plugin.js';

// One self-contained index.html (JS and CSS inlined), used to publish the Claude artifact.
export default defineConfig({ base: './', plugins: [seo(), viteSingleFile()], build: { outDir: 'dist-single', chunkSizeWarningLimit: 2000 } });
