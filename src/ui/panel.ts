import type { AppState, AppStore } from '../state/store.js';
import type { Station } from '../types.js';
import { targetOf } from '../dom.js';

const PIN = '<svg width="14" height="18" viewBox="0 0 14 18" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><path d="M7 0a7 7 0 0 1 7 7c0 5-7 11-7 11S0 12 0 7a7 7 0 0 1 7-7z" fill="#c8372a"/><circle cx="7" cy="7" r="2.6" fill="#fff"/></svg>';

/**
 * Station card: title, body or tabs, previous/next buttons.
 * On short laptop screens only the first block shows until "See more" is pressed.
 */
export function mountPanel(el: HTMLElement, store: AppStore, stations: Station[], liveEl: HTMLElement) {
  const N = stations.length;
  let open = false;
  const render = ({ station: cur, tab }: AppState) => {
    const s = stations[cur];
    const tech = (s.tabs ? s.tabs[tab].tech : s.tech) ?? [];
    const content = (s.tabs ? s.tabs[tab].body : s.body ?? '') + (tech.length ? `<p class="note">${tech.join(', ')}</p>` : '');
    const tabs = s.tabs
      ? `<p class="note" style="margin:4px 0 0">${s.subtitle}</p><div class="tabs" role="tablist" aria-label="${s.name} projects">${s.tabs.map((t, j) => `<button class="tab" role="tab" type="button" id="tab-${j}" data-t="${j}" aria-selected="${j === tab}" aria-controls="tabpanel" tabindex="${j === tab ? 0 : -1}">${t.name}</button>`).join('')}</div>`
      : (s.subtitle ? `<p class="note" style="margin:4px 0 0">${s.subtitle}</p>` : '');
    el.style.setProperty('--st', s.color);
    el.classList.toggle('open', open);
    // "See more" only where the short-screen view hides something: a second block, a long first paragraph, or a list past two items
    const tmp = document.createElement('div'); tmp.innerHTML = content;
    el.classList.toggle('has-more', tmp.children.length > 1 || (tmp.textContent || '').length > 170 || [...tmp.querySelectorAll('ul,ol')].some(l => l.children.length > 2));
    el.innerHTML = `<p class="kick">${PIN}You are here · Station ${cur + 1} of ${N} · ${s.name}</p><h2 class="st">${s.title}</h2>${tabs}<div class="bd" id="tabpanel"${s.tabs ? ` role="tabpanel" aria-labelledby="tab-${tab}"` : ''}>${content}</div><button class="more" type="button" aria-expanded="${open}">${open ? 'See less' : 'See more'}</button><div class="nav"><button class="btn" data-act="prev" type="button" ${cur ? '' : 'disabled'}>Previous stop</button><button class="btn pri" data-act="next" type="button">${cur < N - 1 ? 'Next stop' : 'Ride again'}</button></div>`;
  };
  el.addEventListener('click', e => {
    const tg = targetOf(e); if (!tg) return;
    const t = tg.closest<HTMLElement>('.tab');
    if (t) return store.getState().setTab(+(t.dataset.t ?? 0));
    if (tg.closest('.more')) { open = !open; render(store.getState()); return; }
    const b = tg.closest<HTMLElement>('[data-act]'), act = b?.dataset.act;
    if (act === 'prev' || act === 'next') store.getState()[act]();
  });
  // arrow keys inside the tab list move between tabs (and not between stations)
  el.addEventListener('keydown', e => {
    if (!targetOf(e)?.closest('[role=tablist]') || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault(); e.stopPropagation();
    const s = store.getState(), n = stations[s.station].tabs?.length ?? 1;
    s.setTab((s.tab + (e.key === 'ArrowRight' ? 1 : n - 1)) % n);
    el.querySelector<HTMLElement>('.tab[aria-selected=true]')?.focus();
  });
  render(store.getState());
  store.subscribe((s, p) => {
    if (s.station !== p.station) { open = false; liveEl.textContent = `Station ${s.station + 1} of ${N}: ${stations[s.station].name}`; }
    if (s.station !== p.station || s.tab !== p.tab) render(s);
  });
}
