/**
 * Intro card, recruiter quick view, experience, projects, copy email, footer.
 * The build already writes this markup into index.html (see seo/plugin.ts) so it is readable without
 * JavaScript; here it is only filled in if missing, and the buttons are wired up.
 */
import * as R from '../seo/render.js';
import { byId, targetOf } from '../dom.js';
import type { AppStore } from '../state/store.js';
import type { Profile, Station } from '../types.js';

export function mountRecruiter(profile: Profile, stations: Station[], store: AppStore) {
  const fill = (id: string, html: string) => { const el = document.getElementById(id); if (el && !el.children.length && !el.textContent?.trim()) el.innerHTML = html; return el; };
  fill('intro', R.introHTML(profile)); fill('summary', profile.summary); fill('cta', R.ctaHTML(profile)); fill('mailrow', R.mailHTML(profile));
  fill('facts', R.factsHTML(profile)); fill('exp', R.experienceHTML(profile)); fill('proj', R.projectsHTML(stations));
  fill('skills', R.skillsHTML(profile)); fill('foot', R.footerHTML(profile));
  // section icons (the build adds them; this covers a dev server started before the build plugin existed)
  document.querySelectorAll<HTMLElement>('h3[data-ic]').forEach(h => { if (!h.querySelector('svg')) h.insertAdjacentHTML('afterbegin', R.MAPICONS[h.dataset.ic ?? ''] || ''); });

  // "On the map" in the experience list and in a project's details: ride there
  const ride = (i: number, j: number) => {
    const s = store.getState(); s.goTo(i); s.setTab(j);
    // the map is pinned (sticky) on desktop, so scrollIntoView sees it as already on screen: scroll the page to the top, where the map is
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  byId('exp').addEventListener('click', e => {
    const b = targetOf(e)?.closest<HTMLElement>('[data-i]'); if (b) ride(Number(b.dataset.i), Number(b.dataset.j));
  });

  // project cards open their full story in a dialog
  const dlg = byId<HTMLDialogElement>('pd'), body = byId('pd-body'), act = byId('pd-act');
  let cur: HTMLElement | null = null;
  byId('proj').addEventListener('click', e => {
    const card = targetOf(e)?.closest<HTMLElement>('.pc'); if (!card) return;
    cur = card.parentElement!.querySelector<HTMLElement>('.pd-src'); if (!cur) return;
    body.innerHTML = cur.innerHTML;
    body.querySelector('h3')?.setAttribute('id', 'pd-t');
    dlg.style.setProperty('--c', card.parentElement!.style.getPropertyValue('--c'));
    const url = cur.dataset.url;
    act.innerHTML = (url ? `<a class="btn pri" href="${url}" target="_blank" rel="noopener">Visit site ↗</a>` : '') + '<button class="btn" type="button" data-ride>See it on the map</button>';
    dlg.showModal();
  });
  act.addEventListener('click', e => {
    if (!targetOf(e)?.closest('[data-ride]') || !cur) return;
    dlg.close(); ride(Number(cur.dataset.i), Number(cur.dataset.j));
  });
  dlg.querySelector('.pd-x')!.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  // phones: the core stack shows first, the other groups open on demand
  const skAll = byId('skall'), sk = byId('skills');
  skAll.onclick = () => { const open = sk.classList.toggle('open'); skAll.setAttribute('aria-expanded', String(open)); skAll.textContent = open ? 'Show fewer skills' : 'Show all skills'; };

  const email = profile.facts.find(f => f.email)?.value || '';
  byId('copy').onclick = async () => {
    const o = byId('copied');
    try { await navigator.clipboard.writeText(email); o.textContent = 'Email copied.'; }
    catch (_) { o.textContent = 'Copy blocked here. The email is: ' + email; }
  };
}
