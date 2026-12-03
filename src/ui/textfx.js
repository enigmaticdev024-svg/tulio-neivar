import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { reducedMotion } from '../core/renderer.js';

gsap.registerPlugin(SplitText);

const FLICKER = [0, 0.9, 0.15, 1, 0.4, 1];
const GLYPHS = '/\\_-+*#<>[]01';

/* ───────────────── Scene entrances ───────────────── */

/**
 * Per scene:
 *  - headings (.display / h2 with .split-lines) → chars slide in from x:-40 (expo.out, staggered)
 *  - other .split-lines → each line flickers in
 *  - small UI (.mono, .hint, .cta, list items) → flicker
 * Manifesto statements are excluded: the gate controls them.
 */
export function createSceneText(sceneEls) {
  let splits = [];
  const data = new Map(); // scene el -> { chars:[], lines:[], flickers:[] }

  function build() {
    splits.forEach((s) => s.revert());
    splits = [];
    data.clear();

    sceneEls.forEach((el) => {
      const d = { chars: [], lines: [], flickers: [] };
      el.querySelectorAll('.split-lines').forEach((node) => {
        const isHeading = node.matches('.display, h2');
        const split = new SplitText(node, {
          type: isHeading ? 'lines,chars' : 'lines',
          linesClass: 'split-line',
        });
        splits.push(split);
        if (isHeading) d.chars.push(...split.chars);
        else d.lines.push(...split.lines);
      });
      d.flickers = [...el.querySelectorAll('.mono, .hint, .cta, .footer__links li, .services li')].filter(
        (n) => !n.closest('.manifesto__item') && !n.closest('.split-lines'),
      );
      data.set(el, d);
    });
  }

  function show(el) {
    const d = data.get(el);
    gsap.killTweensOf(el);
    gsap.set(el, { autoAlpha: 1 });
    if (!d) return gsap.timeline();
    const tl = gsap.timeline();
    if (reducedMotion) {
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.4 });
      return tl;
    }
    if (d.chars.length) {
      tl.fromTo(
        d.chars,
        { x: -40, opacity: 0 },
        { x: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.012 },
        0,
      );
    }
    if (d.lines.length) {
      tl.fromTo(d.lines, { opacity: 0 }, { keyframes: { opacity: FLICKER }, duration: 0.6, stagger: 0.08 }, 0.15);
    }
    d.flickers.forEach((n, i) => {
      // Flicker up to the element's own CSS opacity (so .dim stays at 0.5)
      const base = n.dataset.baseOpacity ?? (n.dataset.baseOpacity = getComputedStyle(n).opacity);
      tl.fromTo(
        n,
        { opacity: 0 },
        { keyframes: { opacity: FLICKER.map((v) => v * base) }, duration: 0.6, clearProps: 'opacity' },
        0.3 + i * 0.05,
      );
    });
    return tl;
  }

  function hide(el) {
    gsap.killTweensOf(el);
    return gsap.to(el, { autoAlpha: 0, duration: reducedMotion ? 0.2 : 0.35, ease: 'power2.out' });
  }

  build();

  // Re-split on resize (line breaks change); keep the active scene visible
  let rt = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      const visible = sceneEls.filter((el) => gsap.getProperty(el, 'autoAlpha') > 0);
      build();
      visible.forEach((el) => gsap.set(el, { autoAlpha: 1 }));
    }, 200);
  });

  return { show, hide };
}

/* ───────────────── Scramble hover ───────────────── */

function scramble(el, duration = 0.45) {
  const original = el.dataset.text ?? (el.dataset.text = el.textContent);
  const state = { p: 0 };
  el._scramble?.kill(); // a new scramble always wins over one in progress
  return (el._scramble = gsap.to(state, {
    p: 1,
    duration,
    ease: 'none',
    onUpdate() {
      const reveal = Math.floor(state.p * original.length);
      let out = '';
      for (let i = 0; i < original.length; i++) {
        const c = original[i];
        out += i < reveal || c === ' ' || c === '(' || c === ')' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
    },
    onComplete: () => (el.textContent = original),
  }));
}

/** Text-scramble on hover for every `.random-hover` (delegated, so new nodes work too). */
export function initScrambleHover({ onHover } = {}) {
  const busy = new WeakSet();
  document.addEventListener('pointerover', (e) => {
    const host = e.target.closest?.('.random-hover');
    if (!host || host.contains(e.relatedTarget)) return;
    onHover?.();
    if (reducedMotion) return;
    // Scramble the first plain-text element inside the host
    const target =
      host.childElementCount === 0
        ? host
        : [...host.querySelectorAll('*')].find((n) => n.childElementCount === 0 && !n.classList.contains('sr-only') && n.textContent.trim());
    if (!target || busy.has(target)) return;
    busy.add(target);
    scramble(target).then(() => busy.delete(target));
  });
}

/** Imperative scramble used when text content changes (e.g. works titles). */
export function scrambleTo(el, text, duration = 0.6) {
  el.dataset.text = text;
  el.textContent = text;
  if (reducedMotion) return Promise.resolve();
  return scramble(el, duration).then();
}
