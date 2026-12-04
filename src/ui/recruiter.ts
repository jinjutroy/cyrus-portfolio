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
  fill('intro', R.introHTML(profile)); fill('summary', profile.summary); fill('cta', R.ctaHTML(profile));
  fill('facts', R.factsHTML(profile)); fill('exp', R.experienceHTML(profile)); fill('proj', R.projectsHTML(stations));
  fill('skills', R.skillsHTML(profile)); fill('foot', R.footerHTML(profile));
  // section icons (the build adds them; this covers a dev server started before the build plugin existed)
  document.querySelectorAll<HTMLElement>('h3[data-ic]').forEach(h => { if (!h.querySelector('svg')) h.insertAdjacentHTML('afterbegin', R.MAPICONS[h.dataset.ic ?? ''] || ''); });

  // "See on the map" in the experience list and the projects: ride there
  const toMap = (e: Event) => {
    const b = targetOf(e)?.closest<HTMLElement>('[data-i]'); if (!b) return;
    const s = store.getState(); s.goTo(Number(b.dataset.i)); s.setTab(Number(b.dataset.j));
    // the map is pinned (sticky) on desktop, so scrollIntoView and offsetTop see it as already on screen: scroll the page to the top, where the map is
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  byId('proj').addEventListener('click', toMap);
  byId('exp').addEventListener('click', toMap);

  const email = profile.facts.find(f => f.email)?.value || '';
  byId('copy').onclick = async () => {
    const o = byId('copied');
    try { await navigator.clipboard.writeText(email); o.textContent = 'Email copied.'; }
    catch (_) { o.textContent = 'Copy blocked here. The email is: ' + email; }
  };
}
