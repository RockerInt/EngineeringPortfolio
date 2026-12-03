/**
 * Magnetic calls to action: an element marked [data-magnetic] leans toward the pointer while it is
 * over it, and settles back when it leaves. Transform only, so layout never moves; the CSS
 * transition in global.css does the easing. Fine pointers only, never with reduced motion.
 */

/** Fraction of the pointer's offset from the element's centre that the element follows. */
const PULL = 0.28;

function attach(el: HTMLElement): void {
  el.addEventListener('pointermove', (event) => {
    const box = el.getBoundingClientRect();
    const x = (event.clientX - box.left - box.width / 2) * PULL;
    const y = (event.clientY - box.top - box.height / 2) * PULL;
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  });
  el.addEventListener('pointerleave', () => {
    el.style.transform = '';
  });
}

if (matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach(attach);
}
