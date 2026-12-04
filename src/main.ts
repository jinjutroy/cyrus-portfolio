import './fonts.css';
import './styles.css';
import { stations, profile } from './data/index.js';
import { byId, one } from './dom.js';
import { createAppStore, applyUrlState } from './state/store.js';
import { mountPanel } from './ui/panel.js';
import { mountTickets } from './ui/tickets.js';
import { mountControls } from './ui/controls.js';
import { mountRecruiter } from './ui/recruiter.js';
import { mountReveal } from './ui/reveal.js';
import { mountXpLine } from './ui/xpline.js';
import { mountSmoothScroll } from './ui/smooth.js';

const store = createAppStore(stations);
applyUrlState(store, stations);

// page colours follow the sky (the 3D scene keeps this in sync once it loads; see scene/sky.ts)
{
  const m = store.getState().skyMode, h = m === 'day' ? 12.5 : m === 'sunset' ? 17.7 : m === 'night' ? 22.5 : new Date().getHours() + new Date().getMinutes() / 60;
  document.documentElement.dataset.sky = h < 5 || h >= 19.2 ? 'night' : h < 8 ? 'sunrise' : h < 16.5 ? 'day' : 'sunset';
}

mountRecruiter(profile, stations, store);
mountPanel(byId('panel'), store, stations, byId('live'));
mountTickets(byId('tickets'), byId('done'), store, stations);
mountControls(store);
const hero = one('.hero');
mountReveal(hero);
mountXpLine(byId('exp'));
mountSmoothScroll();

// In dev, play with state from the console: yen.goTo(2), yen.setSky('night'), yen.toggleCab()
if (import.meta.env.DEV) window.yen = store.getState();
if (import.meta.env.DEV) window.yenStore = store;

// touch screens: a short hint on how to look around
if (matchMedia('(pointer: coarse)').matches) one('.tix > p').textContent = 'Tickets · swipe to look around';
// very small phones show the three map buttons as icons only: explain them once
if (matchMedia('(max-width: 479px)').matches) {
  const tip = byId('tip');
  let seen = false; try { seen = localStorage.getItem('yen-tip') === '1'; } catch (_) {}
  if (!seen) { tip.hidden = false; one<HTMLButtonElement>('button', tip).onclick = () => { tip.hidden = true; try { localStorage.setItem('yen-tip', '1'); } catch (_) {} }; }
}

// away from the first stop the intro card folds to one line, so the station card has room on short screens
const stage = one('.stage');
const stacked = matchMedia('(max-width: 700px), (orientation: portrait) and (max-width: 1024px)');
store.subscribe((s, p) => {
  hero.classList.toggle('compact', s.station > 0);
  // stacked layout (phones, portrait tablets): after Next/Previous, bring the map back so the ride is seen
  if (s.rideId !== p.rideId && stacked.matches) {
    const r = stage.getBoundingClientRect(), seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    if (seen < r.height / 2) stage.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
});
hero.classList.toggle('compact', store.getState().station > 0);

const hint = byId('hint');
const showHint = (t: string) => { hint.style.display = 'block'; hint.textContent = t; };

// Load three.js only when the island is on screen, so a visit that goes straight to the
// recruiter view never downloads or runs the 3D. Once loaded, the scene pauses itself off screen.
const canvas = byId<HTMLCanvasElement>('c');
// wait for the font so the station labels drawn into the 3D scene use it
const load = () => Promise.race([document.fonts.load("700 54px 'Be Vietnam Pro'"), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => import('./scene/index.js'))
  .then(({ createScene }) => {
    try { createScene(canvas, store, stations, hero); }
    catch (err) { console.error(err); showHint('3D is not available on this device. Use the station card and tickets to ride.'); }
  })
  .catch(err => { console.error(err); showHint('3D could not load here. Use the station card and tickets to ride.'); });
// The map is pinned (position: sticky) and the next section slides over it. --cover (0..1) says how much
// of the screen that section covers: CSS uses it for the parallax, and the 3D only loads while the map shows.
const cover = hero.nextElementSibling!;
let loaded = false;
const onScroll = () => {
  const top = cover.getBoundingClientRect().top, k = Math.min(1, Math.max(0, 1 - top / innerHeight));
  hero.style.setProperty('--cover', k.toFixed(3));
  if (!loaded && top > innerHeight * .05) { loaded = true; load(); }
};
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
// first check after the browser has jumped to any #anchor, so landing on #recruiters does not load the 3D
if (document.readyState === 'complete') requestAnimationFrame(onScroll); else addEventListener('load', () => requestAnimationFrame(onScroll));
