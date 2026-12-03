import gsap from 'gsap';
import { reducedMotion } from '../core/renderer.js';

/**
 * "/" character progress bar. Progress = real tasks (fonts, shader compile)
 * blended with a minimum cinematic duration so it never flashes.
 * Resolves once the loader has animated out.
 */
export async function runLoader(tasks = []) {
  const root = document.getElementById('loader');
  const bar = document.getElementById('loader-bar');
  const pct = document.getElementById('loader-pct');

  // How many "/" characters fit in one line
  const probe = document.createElement('span');
  probe.textContent = '/';
  bar.appendChild(probe);
  const charW = probe.getBoundingClientRect().width || 10;
  bar.textContent = '';
  const total = Math.max(10, Math.floor(bar.clientWidth / charW) - 1);

  const state = { shown: 0, real: 0 };
  const render = () => {
    const n = Math.round(state.shown * total);
    bar.textContent = '/'.repeat(n);
    pct.textContent = `${String(Math.round(state.shown * 100)).padStart(3, '0')}%`;
  };

  // Track real tasks
  let done = 0;
  const all = Promise.all(
    tasks.map((p) =>
      Promise.resolve(p)
        .catch(() => {})
        .finally(() => (state.real = ++done / Math.max(1, tasks.length))),
    ),
  );

  // Displayed progress chases min(real, time-based) with a minimum duration
  const minDuration = reducedMotion ? 0.6 : 2.4;
  const time = { v: 0 };
  const timeTween = gsap.to(time, { v: 1, duration: minDuration, ease: 'power1.inOut' });
  const ticker = () => {
    const target = Math.min(time.v, tasks.length ? Math.max(state.real, 0.15) : 1);
    state.shown += (target - state.shown) * 0.15;
    if (target >= 1 && state.shown > 0.995) state.shown = 1;
    render();
  };
  gsap.ticker.add(ticker);

  await all;
  await timeTween.then();
  await new Promise((res) => {
    const check = () => (state.shown >= 1 ? res() : requestAnimationFrame(check));
    check();
  });
  gsap.ticker.remove(ticker);

  // Exit: slashes wipe right-to-left, then the panel fades
  const exit = { n: total };
  await gsap
    .timeline()
    .to(exit, {
      n: 0,
      duration: reducedMotion ? 0.2 : 0.7,
      ease: 'power2.in',
      onUpdate: () => (bar.textContent = '/'.repeat(Math.round(exit.n))),
    })
    .to(root.querySelectorAll('.loader__row, .loader__pct'), { autoAlpha: 0, duration: 0.3 }, '<0.3')
    .to(root, { autoAlpha: 0, duration: reducedMotion ? 0.3 : 0.9, ease: 'power2.out' })
    .then();

  root.remove();
}
