import './fonts.css';
import './styles.css';
import stations from './data/stations.json';
import profile from './data/profile.json';
import { createAppStore, applyUrlState } from './state/store.js';
import { mountPanel } from './ui/panel.js';
import { mountTickets } from './ui/tickets.js';
import { mountControls } from './ui/controls.js';
import { mountRecruiter } from './ui/recruiter.js';
import { mountReveal } from './ui/reveal.js';

const store = createAppStore(stations);
applyUrlState(store, stations);

// page colours follow the sky (the 3D scene keeps this in sync once it loads; see scene/sky.js)
{
  const m = store.getState().skyMode, h = m === 'day' ? 12.5 : m === 'sunset' ? 17.7 : m === 'night' ? 22.5 : new Date().getHours() + new Date().getMinutes() / 60;
  document.documentElement.dataset.sky = h < 5 || h >= 19.2 ? 'night' : h < 8 ? 'sunrise' : h < 16.5 ? 'day' : 'sunset';
}

mountRecruiter(profile, stations, store);
mountPanel(document.getElementById('panel'), store, stations, document.getElementById('live'));
mountTickets(document.getElementById('tickets'), document.getElementById('done'), store, stations);
mountControls(store);
mountReveal(document.querySelector('.hero'));

// In dev, play with state from the console: yen.goTo(2), yen.setSky('night'), yen.toggleCab()
if (import.meta.env.DEV) window.yen = store.getState();
if (import.meta.env.DEV) window.yenStore = store;

// touch screens: tell people how to look around
if (matchMedia('(pointer: coarse)').matches) {
  document.querySelector('.tix > p').textContent = 'Tickets · swipe sideways to turn, two fingers to tilt and zoom';
  // first visit on a phone: explain the three icon buttons once
  const tip = document.getElementById('tip');
  let seen = false; try { seen = localStorage.getItem('yen-tip') === '1'; } catch (_) {}
  if (!seen) { tip.hidden = false; tip.querySelector('button').onclick = () => { tip.hidden = true; try { localStorage.setItem('yen-tip', '1'); } catch (_) {} }; }
}

const hint = document.getElementById('hint');
const showHint = t => { hint.style.display = 'block'; hint.textContent = t; };

// Load three.js only when the island is on screen, so a visit that goes straight to the
// recruiter view never downloads or runs the 3D. Once loaded, the scene pauses itself off screen.
const canvas = document.getElementById('c');
// wait for the font so the station labels drawn into the 3D scene use it
const load = () => Promise.race([document.fonts.load("700 54px 'Be Vietnam Pro'"), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => import('./scene/index.js'))
  .then(({ createScene }) => {
    try { createScene(canvas, store, stations, document.querySelector('.hero')); }
    catch (err) { console.error(err); showHint('3D is not available on this device. Use the station card and tickets to ride.'); }
  })
  .catch(err => { console.error(err); showHint('3D could not load here. Use the station card and tickets to ride.'); });
// The map is pinned (position: sticky) and the next section slides over it. --cover (0..1) says how much
// of the screen that section covers: CSS uses it for the parallax, and the 3D only loads while the map shows.
const hero = document.querySelector('.hero'), cover = hero.nextElementSibling;
let loaded = false;
const onScroll = () => {
  const top = cover.getBoundingClientRect().top, k = Math.min(1, Math.max(0, 1 - top / innerHeight));
  hero.style.setProperty('--cover', k.toFixed(3));
  if (!loaded && top > innerHeight * .05) { loaded = true; load(); }
};
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
// first check after the browser has jumped to any #anchor, so landing on #recruiters does not load the 3D
if (document.readyState === 'complete') requestAnimationFrame(onScroll); else addEventListener('load', () => requestAnimationFrame(onScroll));
