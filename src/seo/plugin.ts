/**
 * Vite plugin: writes the recruiter content, head tags (Open Graph, JSON-LD) into index.html at build
 * time, and emits robots.txt, llms.txt and (when SITE_URL is set) sitemap.xml.
 * The public address is https://cyrus.chieuministudio.com/ (override with SITE_URL=... npm run build).
 * Set CF_ANALYTICS_TOKEN to turn on Cloudflare Web Analytics (cookie-free, no consent banner needed).
 */
import { readFileSync } from 'node:fs';
import type { Plugin, ViteDevServer } from 'vite';
import * as R from './render.js';
import type { Profile, Station } from '../types.js';

const load = <T>(f: string): T => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));

export function seo(): Plugin {
  // the portfolio's public address (override with SITE_URL=... for another host)
  const url = (process.env.SITE_URL || 'https://cyrus.chieuministudio.com').replace(/\/?$/, '/');
  let data: { profile: Profile; stations: Station[] } | undefined;
  const read = () => (data = { profile: load<Profile>('profile.json'), stations: load<Station[]>('stations.json') });
  return {
    name: 'yen-seo',
    buildStart() { read(); },
    configureServer(server: ViteDevServer) { read(); server.watcher.on('change', (f: string) => { if (f.replace(/\\/g, '/').includes('/data/')) read(); }); },
    transformIndexHtml(html: string) {
      const { profile, stations } = data ?? read();
      const name = profile.facts.find(f => f.label === 'Name')?.value, title = `${name} · Frontend Engineer Portfolio`;
      const head = [
        url && `<link rel="canonical" href="${url}">`,
        `<meta property="og:type" content="profile">`, `<meta property="og:title" content="${title}">`,
        `<meta property="og:description" content="${profile.summary}">`, url && `<meta property="og:url" content="${url}">`,
        `<meta property="og:image" content="${url}og.jpg">`, `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`,
        `<meta property="og:locale" content="en_US">`, `<meta property="profile:first_name" content="Yên">`, `<meta property="profile:last_name" content="Bùi Ngọc">`,
        `<meta name="twitter:card" content="summary_large_image">`, `<meta name="twitter:title" content="${title}">`,
        `<meta name="twitter:description" content="${profile.summary}">`, `<meta name="twitter:image" content="${url}og.jpg">`,
        `<link rel="alternate" type="text/plain" title="Profile for AI assistants" href="${url}llms.txt">`,
        process.env.CF_ANALYTICS_TOKEN && `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token: process.env.CF_ANALYTICS_TOKEN })}'></script>`,
        `<script type="application/ld+json">${JSON.stringify(R.jsonLd(profile, stations, url))}</script>`,
      ].filter(Boolean).join('\n');
      const I = R.MAPICONS;
      return html
        .replace('<!--seo:head-->', head)
        .replace('<!--seo:intro-->', R.introHTML(profile))
        .replace('<!--seo:summary-->', profile.summary)
        .replace('<!--seo:cta-->', R.ctaHTML(profile))
        .replace('<!--seo:mail-->', R.mailHTML(profile))
        .replace('<!--seo:facts-->', R.factsHTML(profile))
        .replace('<!--seo:exp-->', R.experienceHTML(profile))
        .replace('<!--seo:proj-->', R.projectsHTML(stations))
        .replace('<!--seo:skills-->', R.skillsHTML(profile))
        .replace('<!--seo:foot-->', R.footerHTML(profile))
        .replace(/(<h3 data-ic="(\w+)"[^>]*>)/g, (_m, tag: string, k: string) => tag + (I[k] || ''));
    },
    generateBundle() {
      const { profile, stations } = data ?? read();
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: R.llmsTxt(profile, stations, url) });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `# Search engines and AI assistants are welcome\nUser-agent: *\nAllow: /\n${url ? `\nSitemap: ${url}sitemap.xml\n` : ''}` });
      if (url) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url></urlset>\n` });
    },
  };
}
