/**
 * Smooth page scrolling for mouse wheels: the page glides to where the wheel points instead of jumping.
 * Only for fine pointers (touch and trackpads with momentum keep native scrolling feel through small deltas),
 * never with reduced motion, Ctrl + wheel (map zoom / browser zoom), an open dialog, or inside a scrollable box.
 */
export function mountSmoothScroll() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(pointer: fine)').matches) return;
  const root = document.documentElement;
  let target = scrollY, cur = scrollY, raf = 0, last = 0;
  const max = () => root.scrollHeight - innerHeight;
  // a box under the pointer that can still scroll this way keeps the wheel for itself
  const ownScroller = (el: Element | null, dy: number) => {
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      const s = getComputedStyle(el), oy = s.overflowY;
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
        if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      }
    }
    return false;
  };
  const step = (now: number) => {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    cur += (target - cur) * (1 - Math.exp(-dt * 11));
    if (Math.abs(target - cur) < .5) cur = target;
    scrollTo({ top: cur, behavior: 'instant' });
    raf = cur === target ? 0 : requestAnimationFrame(step);
  };
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented || document.querySelector('dialog[open]')) return;
    // small deltas are trackpads, which already scroll smoothly
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    if (Math.abs(dy) < 40 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (ownScroller(e.target as Element, dy)) return;
    e.preventDefault();
    if (!raf) { cur = scrollY; target = scrollY; last = performance.now(); }
    target = Math.max(0, Math.min(max(), target + dy));
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: false });
  // keyboard, scrollbar or anchor jumps: stop gliding and follow
  const stop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
  addEventListener('keydown', stop); addEventListener('pointerdown', stop);
}
