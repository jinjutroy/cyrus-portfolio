import type { AppState, AppStore } from '../state/store.js';
import type { Station } from '../types.js';
import { one, targetOf } from '../dom.js';

/**
 * Ticket stamps: one per station, with dots for tabbed stations, plus the "Ride complete" note.
 * While the train rides, the strip works like a metro line display: a line fills from the
 * stop it left toward the next one, a small train moves along it, the heading reads
 * "Next stop · …", and the ticket is punched when the train arrives.
 */
export function mountTickets(el: HTMLElement, doneEl: HTMLElement, store: AppStore, stations: Station[]) {
  const N = stations.length;
  const tabKeys = stations.flatMap((s, i) => (s.tabs || []).map((_, j) => `${i}:${j}`));
  const head = one('p', el.parentElement!);
  el.style.gridTemplateColumns = `repeat(${N},minmax(0,1fr))`;
  el.innerHTML = `<div class="line" aria-hidden="true"><i class="fill"></i><b class="car"></b></div>`
    + stations.map((s, i) => `<button class="stamp" type="button" data-i="${i}" aria-label="Ticket: ${s.name}" title="${s.name}"><span class="lbl">${s.name}</span>${s.tabs ? `<span class="dots">${s.tabs.map((_, j) => `<i data-t="${j}"></i>`).join('')}</span>` : ''}</button>`).join('');
  const line = one('.line', el), stamps = [...el.querySelectorAll<HTMLElement>('.stamp')];
  el.addEventListener('click', e => { const b = targetOf(e)?.closest<HTMLElement>('.stamp'); if (b) store.getState().goTo(Number(b.dataset.i)); });

  const render = ({ visited, visitedTabs, trainMoving, station }: AppState) => {
    stamps.forEach(b => {
      const i = Number(b.dataset.i), coming = trainMoving && i === station;
      // the ticket for the stop we are riding to is punched on arrival, not on departure
      const on = visited.has(i) && !coming;
      b.classList.toggle('on', on);
      b.classList.toggle('next', coming);
      b.setAttribute('aria-pressed', String(on));
      b.querySelectorAll<HTMLElement>('.dots i').forEach(d => d.classList.toggle('on', on && visitedTabs.has(`${i}:${d.dataset.t}`)));
    });
    doneEl.classList.toggle('show', !trainMoving && visited.size === N && tabKeys.every(k => visitedTabs.has(k)));
  };

  // centre of a stamp, in px from the left of the strip
  const cx = (i: number) => stamps[i].offsetLeft + stamps[i].offsetWidth / 2;
  // the line is always shown: filled from the start of the strip to where the train is
  const progress = ({ trainMoving, rideFrom, station, rideP }: AppState) => {
    line.classList.toggle('run', trainMoving);
    // the marker moves from the stop the ride left toward the one it is going to, in either direction
    const from = trainMoving ? cx(rideFrom) : cx(station), b = cx(station), x = from + (b - from) * (trainMoving ? rideP : 1), a = 0;
    // green from the very start of the strip; the track stops at the last stop (nothing after it is travelled yet)
    line.style.right = `${el.clientWidth - cx(N - 1)}px`;
    line.style.setProperty('--a', `${a}px`); line.style.setProperty('--x', `${x}px`);
  };

  const idleText = () => head.dataset.idle || head.textContent;
  let arriveT = 0;
  const heading = (s: AppState, p?: AppState) => {
    if (!head.dataset.idle) head.dataset.idle = head.textContent; // main.ts may change the hint text for touch screens first
    clearTimeout(arriveT);
    if (s.trainMoving) { head.innerHTML = `<span class="ride">Next stop · ${stations[s.station].name}</span>`; return; }
    if (p && p.trainMoving) { head.innerHTML = `<span class="ride arrived">Arrived · ${stations[s.station].name}</span>`; arriveT = window.setTimeout(() => { head.textContent = idleText(); }, 2200); return; }
    head.textContent = idleText();
  };

  render(store.getState());
  requestAnimationFrame(() => progress(store.getState()));
  new ResizeObserver(() => progress(store.getState())).observe(el);
  store.subscribe((s, p) => {
    if (s.visited !== p.visited || s.visitedTabs !== p.visitedTabs || s.trainMoving !== p.trainMoving || s.station !== p.station) render(s);
    if (s.trainMoving !== p.trainMoving || s.rideP !== p.rideP || s.station !== p.station) progress(s);
    if (s.trainMoving !== p.trainMoving) heading(s, p);
  });
}
