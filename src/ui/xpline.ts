/**
 * Experience timeline as a ride: the centre line fills as the section scrolls by, and a small train car
 * rides along it; each stop lights up once the car has passed it.
 * Progress: 0 when the top of the list reaches 80% of the viewport height, 1 when its bottom reaches 40%,
 * so the car is always in the reading zone. With reduced motion the line is simply full.
 */
export function mountXpLine(list: HTMLElement) {
  const rail = document.createElement('span'); rail.className = 'xp-rail'; rail.setAttribute('aria-hidden', 'true');
  rail.innerHTML = '<i class="xp-fill"></i>';
  const car = document.createElement('b'); car.className = 'xp-car'; car.setAttribute('aria-hidden', 'true'); car.innerHTML = '<i></i>';
  list.prepend(rail, car); // the car is outside the rail so it can ride above the stop dots
  const fill = rail.querySelector<HTMLElement>('.xp-fill')!;
  const stops = () => [...list.querySelectorAll<HTMLElement>(':scope > li')];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    list.classList.add('xp-static'); stops().forEach(li => li.classList.add('on')); return;
  }
  let shown = -1, raf = 0;
  const draw = () => {
    raf = 0;
    const r = list.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * .8 - r.top) / (r.height + vh * .4)));
    if (Math.abs(p - shown) < .0005) return; shown = p;
    const rr = rail.getBoundingClientRect(), y = p * rr.height;
    fill.style.transform = `scaleY(${p})`;
    car.style.transform = `translate(-50%, ${y}px)`;
    car.classList.toggle('park', p <= 0 || p >= 1);
    // a stop lights up once the car (its middle) has reached the stop's dot
    for (const li of stops()) li.classList.toggle('on', li.getBoundingClientRect().top + 14 - rr.top <= y + 1);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { shown = -1; ask(); });
  new ResizeObserver(() => { shown = -1; ask(); }).observe(list);
  draw();
}
