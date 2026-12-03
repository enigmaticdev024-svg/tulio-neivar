import gsap from 'gsap';

/** Custom blend-mode dot cursor; grows over interactive elements. Desktop only (CSS hides it on touch). */
export function initCursor() {
  const el = document.getElementById('cursor');
  if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });
  gsap.set(el, { autoAlpha: 0 });

  window.addEventListener('pointermove', (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
    gsap.to(el, { autoAlpha: 1, duration: 0.3, overwrite: 'auto' });
  });
  document.addEventListener('pointerleave', () => gsap.to(el, { autoAlpha: 0, duration: 0.3 }));

  const interactive = 'a, button, .random-hover';
  document.addEventListener('pointerover', (e) => el.classList.toggle('is-hover', !!e.target.closest?.(interactive)));
  window.addEventListener('pointerdown', () => el.classList.add('is-down'));
  window.addEventListener('pointerup', () => el.classList.remove('is-down'));
}
