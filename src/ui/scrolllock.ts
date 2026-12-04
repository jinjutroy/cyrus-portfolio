/**
 * While a dialog is open the page behind it does not scroll (also on iOS Safari, where overflow: hidden on body is not enough):
 * the body is pinned with position: fixed at the current offset and put back exactly where it was on close.
 */
export function mountScrollLock() {
  const body = document.body;
  let y = 0, locked = false;
  const lock = () => {
    if (locked) return; locked = true; y = scrollY;
    const gap = innerWidth - document.documentElement.clientWidth; // keep the layout from shifting when the scrollbar goes
    Object.assign(body.style, { position: 'fixed', top: `-${y}px`, left: '0', right: '0', paddingRight: gap ? `${gap}px` : '' });
  };
  const unlock = () => {
    if (!locked) return; locked = false;
    Object.assign(body.style, { position: '', top: '', left: '', right: '', paddingRight: '' });
    scrollTo({ top: y, behavior: 'instant' });
  };
  const sync = () => (document.querySelector('dialog[open]') ? lock() : unlock());
  new MutationObserver(sync).observe(body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  sync();
}
