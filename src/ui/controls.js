import { ICONS } from './icons.js';

/** Header icon buttons (Sky, Cab view, Auto tour) and arrow keys. Text lives in title and aria-label. */
export function mountControls(store) {
  const sky = document.getElementById('sky'), fp = document.getElementById('fp'), tour = document.getElementById('tour');
  sky.onclick = () => store.getState().cycleSky();
  fp.onclick = () => store.getState().toggleCab();
  tour.onclick = () => store.getState().toggleTour();
  document.addEventListener('keydown', e => {
    const s = store.getState();
    if (e.key === 'ArrowRight') s.goTo(s.station + 1);
    if (e.key === 'ArrowLeft') s.goTo(s.station - 1);
  });
  const set = (el, icon, label, on, text) => {
    if (el.dataset.icon !== icon || el.dataset.text !== text) { el.innerHTML = ICONS[icon] + `<span class="ico-t">${text}</span>`; el.dataset.icon = icon; el.dataset.text = text; }
    el.title = label; el.setAttribute('aria-label', label);
    if (on !== undefined) { el.setAttribute('aria-pressed', on); el.classList.toggle('pri', on); }
  };
  const render = s => {
    set(sky, s.skyMode, s.skyLabel + ' (click to change)', undefined, { auto: 'Live sky', day: 'Day', sunset: 'Sunset', night: 'Night' }[s.skyMode]);
    set(fp, 'cab', 'Cab view: ' + (s.cabView ? 'on' : 'off'), s.cabView, 'Cab view');
    set(tour, s.autoTour ? 'pause' : 'play', 'Auto tour: ' + (s.autoTour ? 'on' : 'off'), s.autoTour, s.autoTour ? 'Pause tour' : 'Auto tour');
  };
  render(store.getState());
  store.subscribe(render);
}
