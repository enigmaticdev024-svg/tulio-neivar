import gsap from 'gsap';
import { createRenderer, isMobile } from './core/renderer.js';
import { createSceneManager } from './core/sceneManager.js';
import { createWorld } from './scenes/world.js';
import { heroStation } from './scenes/s0-hero.js';
import { aboutStation } from './scenes/s1-about.js';
import { worksStation } from './scenes/s2-works.js';
import { manifestoStation } from './scenes/s3-manifesto.js';
import { ringsStation } from './scenes/s4-rings.js';
import { footerStation } from './scenes/s5-footer.js';
import { renderScenes } from './ui/render.js';
import { runLoader } from './ui/loader.js';
import { createSceneText, initScrambleHover, scrambleTo } from './ui/textfx.js';
import { initCursor } from './ui/cursor.js';
import { createWorks } from './ui/works.js';
import { createManifestoGate } from './ui/manifestoGate.js';
import { createAudio } from './ui/audio.js';

const SCENE = { hero: 0, about: 1, works: 2, manifesto: 3, rings: 4, footer: 5 };

document.getElementById('year').textContent = new Date().getFullYear();

/* ── 3D ── */
const sceneEls = renderScenes(document.getElementById('ui-layer'));
const ctx = createRenderer(document.getElementById('webgl'));
const world = createWorld({ ...ctx, isMobile }, [
  heroStation,
  aboutStation,
  worksStation,
  manifestoStation,
  ringsStation,
  footerStation,
]);
ctx.onTick((t, dt) => world.update(t, dt));

/* ── UI basics (available during loading) ── */
const audio = createAudio();
initCursor();
initScrambleHover({ onHover: audio.hover });
document.addEventListener('click', (e) => e.target.closest?.('a, button') && audio.click());

/* ── Load ── */
world.update(0, 0);
const compile = ctx.renderer.compileAsync
  ? ctx.renderer.compileAsync(ctx.scene, ctx.camera)
  : Promise.resolve(ctx.renderer.compile(ctx.scene, ctx.camera));
ctx.start();
await runLoader([document.fonts.ready, compile]);

/* ── Navigation ── */
const text = createSceneText(sceneEls);
let gate;
const manager = createSceneManager({
  world,
  sceneEls,
  onLeave: (i, el) => {
    text.hide(el);
    if (i === SCENE.manifesto) gate.leave();
    audio.whoosh();
  },
  onEnter: (i, el, from) => {
    text.show(el);
    if (i === SCENE.manifesto) gate.enter(from);
  },
});

gate = createManifestoGate({
  manager,
  sceneIndex: SCENE.manifesto,
  sceneEl: sceneEls[SCENE.manifesto],
  station: world.stations[SCENE.manifesto],
});

const works = createWorks({ manager, worksStation: world.stations[SCENE.works], worksIndex: SCENE.works });

/* ── Nav ── */
const jump = (i) => () => (works.isOpen ? (works.close(), setTimeout(() => manager.goTo(i), 500)) : manager.goTo(i));
document.getElementById('nav-logo').addEventListener('click', jump(SCENE.hero));
document.getElementById('nav-manifesto').addEventListener('click', jump(SCENE.manifesto));
document.getElementById('nav-contact').addEventListener('click', jump(SCENE.footer));
document.getElementById('nav-works').addEventListener('click', () => (works.isOpen ? works.close() : works.open()));
sceneEls[SCENE.works].querySelector('[data-open-works]')?.addEventListener('click', () => works.open());

// Copy-to-clipboard contacts (e.g. Discord username)
document.querySelectorAll('[data-copy]').forEach((btn) => {
  const label = btn.querySelector('span');
  const original = label.textContent;
  let timer = 0;
  btn.addEventListener('click', async () => {
    let msg = 'Copied!';
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
    } catch {
      msg = btn.dataset.copy; // clipboard blocked: at least show the username
    }
    scrambleTo(label, msg, 0.3);
    clearTimeout(timer);
    timer = setTimeout(() => scrambleTo(label, original, 0.3), 1600);
  });
});

/* ── Intro ── */
gsap.set('#nav', { autoAlpha: 1 });
gsap
  .timeline({ onComplete: () => manager.enable() })
  .fromTo(
    ['.nav__logo', '.nav__links button'],
    { autoAlpha: 0 },
    { autoAlpha: 1, keyframes: { opacity: [0, 1, 0.2, 1] }, duration: 0.6, stagger: 0.08 },
  )
  .add(text.show(sceneEls[SCENE.hero]), 0.1)
  .to('#progress-fill', { opacity: 1, duration: 0.6 }, 0.4)
  .to('.audio-btn', { opacity: 1, duration: 0.6 }, 0.5)
  .to('.copyright', { opacity: 0.5, duration: 0.6 }, 0.6);

// Expose for debugging in the console
window.__portfolio = { manager, works, world };
