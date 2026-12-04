import { ICONS } from './icons.js';
import { byId } from '../dom.js';
import type { AppState, AppStore } from '../state/store.js';

/** Header icon buttons (Sky, Cab view, Auto tour) and arrow keys. Text lives in title and aria-label. */
export function mountControls(store: AppStore) {
  const sky = byId('sky'), fp = byId('fp'), tour = byId('tour');
  sky.onclick = () => store.getState().cycleSky();
  fp.onclick = () => store.getState().toggleCab();
  tour.onclick = () => store.getState().toggleTour();
  // arrow keys ride the line only while the map is on screen, and never while typing
  const hero = document.querySelector<HTMLElement>('.hero');
  document.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (Number(hero?.style.getPropertyValue('--cover') || 0) >= .5 || (hero && hero.getBoundingClientRect().bottom < innerHeight * .4)) return;
    if ((e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable], dialog, [role=tablist]')) return;
    const s = store.getState();
    if (e.key === 'ArrowRight') s.goTo(s.station + 1);
    if (e.key === 'ArrowLeft') s.goTo(s.station - 1);
  });
  const set = (el: HTMLElement, icon: keyof typeof ICONS, label: string, on: boolean | undefined, text: string) => {
    if (el.dataset.icon !== icon || el.dataset.text !== text) { el.innerHTML = ICONS[icon] + `<span class="ico-t">${text}</span>`; el.dataset.icon = icon; el.dataset.text = text; }
    el.title = label; el.setAttribute('aria-label', label);
    if (on !== undefined) { el.setAttribute('aria-pressed', String(on)); el.classList.toggle('pri', on); }
  };
  const render = (s: AppState) => {
    const skyText = { auto: 'Live sky', day: 'Day', sunset: 'Sunset', night: 'Night' }[s.skyMode];
    // accessible names start with the visible text (WCAG 2.5.3)
    set(sky, s.skyMode, `${skyText}: ${s.skyLabel}. Click to change`, undefined, skyText);
    set(fp, 'cab', 'Cab view', s.cabView, 'Cab view');
    set(tour, s.autoTour ? 'pause' : 'play', s.autoTour ? 'Pause tour' : 'Auto tour', s.autoTour, s.autoTour ? 'Pause tour' : 'Auto tour');
  };
  render(store.getState());
  store.subscribe(render);
}
