import type { AppState, AppStore } from '../state/store.js';
import type { Station } from '../types.js';
import { targetOf } from '../dom.js';

const PIN = '<svg width="14" height="18" viewBox="0 0 14 18" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><path d="M7 0a7 7 0 0 1 7 7c0 5-7 11-7 11S0 12 0 7a7 7 0 0 1 7-7z" fill="#c8372a"/><circle cx="7" cy="7" r="2.6" fill="#fff"/></svg>';

/**
 * Station card. Beside the map it is a short summary (title, one or two lines, a few tech chips, contact buttons
 * at the last stop) with a Details button that opens the full story in a dialog, so the map stays the focus.
 * On phones and portrait tablets, where the card sits under the map, the full story shows in the card.
 */
export function mountPanel(el: HTMLElement, store: AppStore, stations: Station[], liveEl: HTMLElement) {
  const N = stations.length;
  const part = ({ station: cur, tab }: AppState) => {
    const s = stations[cur], t = s.tabs?.[tab];
    const tech = (t ? t.tech : s.tech) ?? [], body = t ? t.body : s.body ?? '';
    const tmp = document.createElement('div'); tmp.innerHTML = body;
    const sum = (t ? t.summary : s.summary) || tmp.querySelector('p')?.textContent || '';
    return { s, t, tech, body, sum, cta: tmp.querySelector('.cta')?.outerHTML ?? '' };
  };
  const sub = (t?: string) => { if (!t) return ''; const [d, ...r] = t.split(' · '); return d + (r.length ? `<span class="sub-x"> · ${r.join(' · ')}</span>` : ''); };
  const render = (st: AppState) => {
    const { station: cur, tab } = st, { s, tech, body, sum, cta } = part(st);
    const content = body + (tech.length ? `<p class="note">${tech.join(', ')}</p>` : '');
    const tabs = s.tabs
      ? `<p class="note" style="margin:4px 0 0">${sub(s.subtitle)}</p><div class="tabs" role="tablist" aria-label="${s.name} projects">${s.tabs.map((t, j) => `<button class="tab" role="tab" type="button" id="tab-${j}" data-t="${j}" aria-selected="${j === tab}" aria-controls="tabpanel" tabindex="${j === tab ? 0 : -1}">${t.name}</button>`).join('')}</div>`
      : (s.subtitle ? `<p class="note" style="margin:4px 0 0">${sub(s.subtitle)}</p>` : '');
    el.style.setProperty('--st', s.color);
    el.innerHTML = `<p class="kick">${PIN}You are here · Station ${cur + 1} of ${N} · ${s.name}</p><h2 class="st">${s.title}</h2>${tabs}`
      + `<div class="sum"><p class="sum-t">${sum}</p>${cta}</div>`
      + `<div class="bd" id="tabpanel"${s.tabs ? ` role="tabpanel" aria-labelledby="tab-${tab}"` : ''}>${content}</div>`
      + `<div class="nav"><button class="dt link" data-act="details" type="button" aria-haspopup="dialog">Details</button><button class="btn" data-act="prev" type="button" ${cur ? '' : 'disabled'}>Previous</button><button class="btn pri" data-act="next" type="button">${cur < N - 1 ? 'Next stop' : 'Ride again'}</button></div>`;
  };
  // the full story of the station (and open tab) in a panel that slides in from the right, the map stays in view
  const dlg = document.getElementById('pd') as HTMLDialogElement | null, pb = document.getElementById('pd-body'), pa = document.getElementById('pd-act');
  const fill = () => {
    if (!dlg || !pb || !pa) return;
    const st = store.getState(), { s, t, tech, body } = part(st), cur = st.station;
    const ptabs = s.tabs ? `<div class="tabs pd-tabs" role="tablist" aria-label="${s.name} projects">${s.tabs.map((x, j) => `<button class="tab" role="tab" type="button" data-pt="${j}" aria-selected="${j === st.tab}" tabindex="${j === st.tab ? 0 : -1}">${x.name}</button>`).join('')}</div>` : '';
    pb.innerHTML = `<p class="kick">Station ${cur + 1} of ${N} · ${s.name}</p>${ptabs}<h3 id="pd-t">${t ? (t.detailTitle || t.name) : s.title}</h3>`
      + (t ? `<p class="note">${s.title}${s.subtitle ? ' · ' + s.subtitle : ''}</p>` : s.subtitle ? `<p class="note">${s.subtitle}</p>` : '')
      + body + (tech.length ? `<p class="pd-tech">${tech.map(x => `<span class="chip">${x}</span>`).join('')}</p>` : '');
    pa.innerHTML = (t?.url ? `<a class="btn" href="${t.url}" target="_blank" rel="noopener">Visit site ↗</a>` : '')
      + `<span class="pd-nav"><button class="btn" data-go="prev" type="button" ${cur ? '' : 'disabled'}>Previous</button><button class="btn pri" data-go="next" type="button">${cur < N - 1 ? 'Next stop' : 'Ride again'}</button></span>`;
    dlg.style.setProperty('--c', s.color);
  };
  const details = () => { if (!dlg) return; dlg.classList.add('side'); fill(); dlg.showModal(); pb?.parentElement?.scrollTo(0, 0); };
  dlg?.addEventListener('close', () => dlg.classList.remove('side'));
  pb?.addEventListener('click', e => {
    const j = targetOf(e)?.closest<HTMLElement>('[data-pt]')?.dataset.pt;
    if (j !== undefined) { store.getState().setTab(+j); pb.querySelector<HTMLElement>(`[data-pt="${j}"]`)?.focus(); }
  });
  pa?.addEventListener('click', e => {
    if (!dlg?.classList.contains('side')) return;
    const g = targetOf(e)?.closest<HTMLElement>('[data-go]')?.dataset.go;
    if (g === 'prev' || g === 'next') store.getState()[g]();
  });
  el.addEventListener('click', e => {
    const tg = targetOf(e); if (!tg) return;
    const t = tg.closest<HTMLElement>('.tab');
    if (t) return store.getState().setTab(+(t.dataset.t ?? 0));
    const b = tg.closest<HTMLElement>('[data-act]'), act = b?.dataset.act;
    if (act === 'details') return details();
    if (act === 'prev' || act === 'next') store.getState()[act]();
  });
  el.addEventListener('keydown', e => {
    if (!targetOf(e)?.closest('[role=tablist]') || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault(); e.stopPropagation();
    const s = store.getState(), n = stations[s.station].tabs?.length ?? 1;
    s.setTab((s.tab + (e.key === 'ArrowRight' ? 1 : n - 1)) % n);
    el.querySelector<HTMLElement>('.tab[aria-selected=true]')?.focus();
  });
  render(store.getState());
  store.subscribe((s, p) => {
    if (s.station !== p.station) { liveEl.textContent = `Station ${s.station + 1} of ${N}: ${stations[s.station].name}`; }
    if (s.station !== p.station || s.tab !== p.tab) { render(s); if (dlg?.open && dlg.classList.contains('side')) fill(); }
  });
}
