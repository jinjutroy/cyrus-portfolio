# Cyrus portfolio · The Yen Line 3D

Yen's portfolio: ride a 3D metro from the hometown village into the city.
Vite + three.js (r128, Lite graphics), plain JavaScript.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/, deploy anywhere (Vercel, Cloudflare Pages, GitHub Pages)
```

## Where things live

| What | File |
|---|---|
| Station text, tabs, colours, position on the track | `src/data/stations.json` |
| Intro, recruiter facts, email, skills, footer | `src/data/profile.json` |
| Shared state and actions | `src/state/store.js` |
| Station card, tickets, header buttons, recruiter view | `src/ui/*.js` |
| 3D scene, one file per part (track, city, village, train, sky, camera…) | `src/scene/*.js` |
| Styles | `src/styles.css` |

## State

One store (`zustand/vanilla`) holds everything the UI and the scene share:

| State | Values |
|---|---|
| `station` | 0 to 4 |
| `tab` | open tab at a station with tabs |
| `visited`, `visitedTabs` | stamps already collected |
| `skyMode` | `auto`, `day`, `sunset`, `night` |
| `skyLabel` | text on the Sky button (written by the scene) |
| `cabView`, `autoTour` | true / false |
| `trainMoving` | true while the train runs (written by the scene) |

Actions: `goTo(i)`, `next()`, `prev()`, `setTab(j)`, `setSky(mode)`, `cycleSky()`,
`setCab(on)`, `toggleCab()`, `setTour(on)`, `toggleTour()`.

**Open a state from the URL:** `?station=3&sky=night&cab=1&tour=1&tab=2`
(`station` is 1-based or a station id like `mango`).

**In dev, from the browser console:** `yen.goTo(2)`, `yen.setSky('night')`, `yen.toggleCab()`,
`yenStore.getState()` to read the current state.

Per-frame values (train position on the track, camera angles) stay inside the scene.

## Notes

- Build order in `src/scene/index.js` matters: houses and trees are placed with a seeded random,
  so changing the order moves them.
- three.js is pinned to 0.128.0 to keep the colours identical to the original artifact.
  Upgrading changes colour management and is a separate step.

## SEO and AI search

`src/seo/plugin.js` writes the recruiter content, Open Graph tags and schema.org JSON-LD straight into
`index.html` at build time, and emits `robots.txt`, `sitemap.xml` and `llms.txt` (a plain-text profile for AI assistants).
The HTML for those parts comes from `src/seo/render.js`, shared with the page at runtime.

- Public address: `https://cyrus.chieuministudio.com/` by default, change with `SITE_URL=https://… npm run build`.
- Cloudflare Web Analytics: `CF_ANALYTICS_TOKEN=… npm run build` adds the cookie-free beacon.
