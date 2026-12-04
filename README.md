# Cyrus portfolio · The Yen Line 3D

**Bùi Ngọc Yên, Frontend Engineer.** 5 years of ReactJS, NextJS and TypeScript, from marketing sites
for global game titles at Gameloft to AI-assisted ad tech at Knorex. Ho Chi Minh City, Vietnam.

This portfolio is a small 3D island you can ride: a metro line runs from my hometown village, through my junior
years and Gameloft, to Knorex, and on to the airport, where the next stop is your team.

**[▶ Open the live portfolio](https://jinjutroy.github.io/cyrus-portfolio/)** ·
[Email](mailto:buingocyen055@gmail.com) ·
[LinkedIn](https://www.linkedin.com/in/buingocyen055/) ·
[CV (PDF)](https://drive.google.com/file/d/1CcoU5RMzpS9oyMC0hWiPdypROHNNLCW1/view?usp=sharing)

![The Yen Line 3D: the hometown station](docs/hero.jpg)

| Gameloft at sunset | Knorex at night |
|---|---|
| ![Gameloft station at sunset](docs/gameloft-sunset.jpg) | ![Knorex station at night](docs/knorex-night.jpg) |
| **Last stop: your team** | **Recruiter quick view** |
| ![The last stop and the airport](docs/your-team.jpg) | ![Recruiter quick view](docs/recruiter.jpg) |

<p align="center"><img src="docs/mobile.jpg" alt="The portfolio on a phone" width="300"></p>

## What is in it

- **Ride the line:** five stations, each a chapter of my career, with a short station card (See more for the
  details), project tabs and tickets that get a "Y" stamp as the train passes. Auto tour, cab view, drag to look
  around, Ctrl + scroll to zoom.
- **Always one click from contact:** an intro card with an "Open to work" badge that folds into a small bar with
  Email and CV after the first stop.
- **A living city:** day, sunset and night skies that follow the visitor's clock, light rain, traffic, a ferry,
  patrol cars, a lighthouse beacon and a plane that takes off and lands at the last stop.
- **Recruiter quick view:** summary, contact buttons and key facts on one screen, work history on a metro line,
  top project cards that open a details dialog, and skills with the core stack up front. All readable without the 3D.
- **Fits any screen:** on short laptop screens the station card stays small so the map keeps the focus; on phones
  the map and the card stack.
- **Light and accessible:** the 3D loads only when the map is on screen and pauses when it is covered; lighter
  graphics on phones; keyboard controls and reduced-motion support.
- **Findable:** recruiter content is pre-rendered into the HTML, with schema.org data, Open Graph and an `llms.txt`
  profile for AI assistants.

**Built with:** Vite, three.js, TypeScript (strict), zustand (vanilla store), Be Vietnam Pro.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run typecheck  # tsc, no emit
npm run build    # type check, then static site in dist/ (deploy anywhere: Vercel, Cloudflare Pages, GitHub Pages)
```

## Where things live

| What | File |
|---|---|
| Station text, tabs, colours, position on the track | `src/data/stations.json` |
| Intro, recruiter facts, email, skills, footer | `src/data/profile.json` |
| Content types (stations, profile) | `src/types.ts` |
| Shared state and actions | `src/state/store.ts` |
| Station card, tickets, header buttons, recruiter view | `src/ui/*.ts` |
| 3D scene, one file per part (track, city, village, train, sky, camera…) | `src/scene/*.ts` |
| Shared scene context and its type | `src/scene/ctx.ts` |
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

- Build order in `src/scene/index.ts` matters: houses and trees are placed with a seeded random,
  so changing the order moves them.
- three.js is pinned to 0.128.0 to keep the colours identical to the original artifact.
  Upgrading changes colour management and is a separate step.

## SEO and AI search

`src/seo/plugin.ts` writes the recruiter content, Open Graph tags and schema.org JSON-LD straight into
`index.html` at build time, and emits `robots.txt`, `sitemap.xml` and `llms.txt` (a plain-text profile for AI assistants).
The HTML for those parts comes from `src/seo/render.ts`, shared with the page at runtime.

- Live on GitHub Pages: every push to `main` builds and deploys `https://jinjutroy.github.io/cyrus-portfolio/` (`.github/workflows/pages.yml`).
- Public address for a local build: `https://cyrus.chieuministudio.com/` by default, change with `SITE_URL=https://… npm run build`.
- Cloudflare Web Analytics: `CF_ANALYTICS_TOKEN=… npm run build` adds the cookie-free beacon.
