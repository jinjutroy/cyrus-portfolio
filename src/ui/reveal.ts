/**
 * Entrance animations, each played once:
 * - first load: the map fades in, then header, station card, the ticket rail draws itself and the tickets appear one by one;
 * - lower sections: headings, notes, facts and project cards slide up when they scroll into view, a little apart;
 * - numbers (the "5 years" of experience) count up from 0 when they come into view.
 * With reduced motion everything shows at once.
 */
export function mountReveal(hero: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // 1. first load: the CSS under .intro plays once; the class goes so the tickets' own stamp/pulse animations take over
  hero.classList.add('intro');
  hero.querySelectorAll<HTMLElement>('.tickets .stamp').forEach((s, i) => s.style.setProperty('--i', String(i)));
  setTimeout(() => hero.classList.remove('intro'), 1500);

  // 2 and 4. sections below the map
  if (!('IntersectionObserver' in window)) return;
  const groups = [...document.querySelectorAll('.band .wrap')].flatMap(w => w.matches('.hr') ? [...w.children] : [w]);
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target); e.target.classList.add('in');
    e.target.querySelectorAll<HTMLElement>('[data-count]').forEach(countUp);
  }), { rootMargin: '0px 0px -12% 0px' });
  groups.forEach(g => {
    const items = g.matches('.note') ? [g as HTMLElement] : [...g.querySelectorAll<HTMLElement>(':scope > *, .facts > *, .proj > article, .exp > li')].filter(el => !el.matches('.facts, .proj, .exp, .sr'));
    // only what is still below the screen at load slides in; anything already in view (for example after a jump to #recruiters) shows at once
    items.filter(el => el.getBoundingClientRect().top > innerHeight).forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--d', `${Math.min(i, 12) * .05}s`); });
    g.classList.add('rv-group'); io.observe(g);
  });
  // leading numbers in the facts, such as "5 years", count up
  document.querySelectorAll('.band .facts dd').forEach(dd => {
    const t = dd.firstChild; if (!(t instanceof Text)) return;
    const m = /^(\d{1,2})(\D)/.exec(t.data); if (!m) return;
    const n = document.createElement('span'); n.dataset.count = m[1]; n.textContent = '0';
    t.data = t.data.slice(m[1].length); dd.insertBefore(n, t);
  });
}

function countUp(el: HTMLElement) {
  const to = Number(el.dataset.count), t0 = performance.now(), D = 600;
  const f = (now: number) => { const k = Math.min(1, (now - t0) / D); el.textContent = String(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
