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
  // the car eases toward the scroll position (no jumps), and stops lighting up as it passes them
  let goal = 0, shown = -1, raf = 0, last = 0;
  const measure = () => { const r = list.getBoundingClientRect(), vh = innerHeight; goal = Math.min(1, Math.max(0, (vh * .8 - r.top) / (r.height + vh * .4))); };
  const draw = (now: number) => {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    measure();
    const p = shown < 0 ? goal : shown + (goal - shown) * (1 - Math.exp(-dt * 7));
    shown = Math.abs(goal - p) < .0008 ? goal : p;
    const rr = rail.getBoundingClientRect(), y = shown * rr.height;
    fill.style.transform = `scaleY(${shown})`;
    car.style.transform = `translate(-50%, ${y}px)`;
    car.classList.toggle('park', shown <= 0 || shown >= 1);
    for (const li of stops()) li.classList.toggle('on', li.getBoundingClientRect().top + 14 - rr.top <= y + 1);
    raf = shown === goal ? 0 : requestAnimationFrame(draw);
  };
  const ask = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  new ResizeObserver(ask).observe(list);
  draw(performance.now());
}
