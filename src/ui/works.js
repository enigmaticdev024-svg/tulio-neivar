import gsap from 'gsap';
import { projects } from '../content.js';
import { scrambleTo } from './textfx.js';
import { reducedMotion } from '../core/renderer.js';

/**
 * Full-screen works overlay. Opening it flies the camera to the Works scene,
 * pauses scene navigation, and each project tints the 3D scene with its accent.
 * Keys: ←/→ change project, Esc closes.
 */
export function createWorks({ manager, worksStation, worksIndex = 2, onOpen, onClose }) {
  const root = document.getElementById('works');
  const media = document.getElementById('works-media');
  const title = document.getElementById('works-title');
  const meta = document.getElementById('works-meta');
  const skills = document.getElementById('works-skills');
  const count = document.getElementById('works-count');
  const link = document.getElementById('works-link');

  let current = 0;
  let isOpen = false;
  const pad = (n) => String(n).padStart(2, '0');

  function mediaFor(p) {
    if (p.video) {
      const v = document.createElement('video');
      Object.assign(v, { src: p.video, muted: true, loop: true, autoplay: true, playsInline: true });
      return v;
    }
    const g = document.createElement('div');
    g.className = 'works__gradient';
    g.style.background = `radial-gradient(120% 90% at 70% 35%, ${p.accent}cc 0%, ${p.accent}55 35%, transparent 70%)`;
    return g;
  }

  function show(i, direction = 1) {
    current = (i + projects.length) % projects.length;
    const p = projects[current];

    // Media crossfade
    const next = mediaFor(p);
    media.appendChild(next);
    const old = [...media.children].filter((c) => c !== next && !c.dataset.leaving);
    old.forEach((c) => (c.dataset.leaving = '1'));
    gsap.fromTo(next, { opacity: 0, xPercent: reducedMotion ? 0 : 4 * direction }, { opacity: 1, xPercent: 0, duration: 0.9, ease: 'power3.out' });
    gsap.to(old, { opacity: 0, duration: 0.6, onComplete: () => old.forEach((c) => c.remove()) });

    count.textContent = `${pad(current + 1)} / ${pad(projects.length)}`;
    meta.textContent = `${p.subtitle} — ${p.role} — ${p.year}`;
    skills.textContent = p.skills;
    const hasLink = p.link && p.link !== '#';
    link.href = hasLink ? p.link : '#';
    link.style.display = hasLink ? '' : 'none';
    scrambleTo(title, p.title);
    gsap.fromTo([meta, skills], { opacity: 0 }, { opacity: 0.5, duration: 0.6, stagger: 0.08, delay: 0.15 });

    worksStation?.setAccent(p.accent);
  }

  function open(i = current) {
    if (isOpen) return;
    isOpen = true;
    manager.goTo(worksIndex, { force: true });
    manager.disable();
    root.setAttribute('aria-hidden', 'false');
    gsap.to(root, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' });
    gsap.to('#ui-layer', { autoAlpha: 0, duration: 0.4 });
    show(i);
    onOpen?.();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.setAttribute('aria-hidden', 'true');
    gsap.to(root, { autoAlpha: 0, duration: 0.5, ease: 'power2.in', onComplete: () => manager.enable() });
    gsap.to('#ui-layer', { autoAlpha: 1, duration: 0.6, delay: 0.3 });
    onClose?.();
  }

  document.getElementById('works-close').addEventListener('click', close);
  document.getElementById('works-next').addEventListener('click', () => show(current + 1, 1));
  document.getElementById('works-prev').addEventListener('click', () => show(current - 1, -1));
  link.addEventListener('click', (e) => link.getAttribute('href') === '#' && e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') show(current + 1, 1);
    if (e.key === 'ArrowLeft') show(current - 1, -1);
  });

  return {
    open,
    close,
    get isOpen() {
      return isOpen;
    },
  };
}
