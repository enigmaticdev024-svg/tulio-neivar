import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { reducedMotion } from './renderer.js';

gsap.registerPlugin(Observer);

/**
 * Step-based navigation between scenes.
 *  - wheel / touch-swipe / keyboard → next / prev
 *  - tweens world.state.progress (camera travel)
 *  - calls onLeave(i) / onEnter(i) so the UI can animate
 *  - interceptors: a scene may "consume" an intent (e.g. the manifesto gate)
 */
export function createSceneManager({ world, sceneEls, onLeave, onEnter }) {
  const count = world.count;
  const listeners = new Set();
  const interceptors = new Map(); // sceneIndex -> (dir) => boolean (true = consumed)
  const progressFill = document.getElementById('progress-fill');

  let index = 0;
  let animating = false;
  let enabled = false;

  function emit() {
    listeners.forEach((fn) => fn(index));
  }

  function updateProgressBar() {
    if (!progressFill) return;
    const track = progressFill.parentElement.clientHeight - progressFill.clientHeight - 8;
    progressFill.style.transform = `translateY(${(world.state.progress / (count - 1)) * track}px)`;
  }

  function goTo(target, { force = false } = {}) {
    target = gsap.utils.clamp(0, count - 1, target);
    if ((animating && !force) || target === index) return;
    const from = index;
    index = target;
    animating = true;

    onLeave?.(from, sceneEls[from], target);
    emit();

    const distance = Math.abs(target - from);
    const duration = reducedMotion ? 0.6 : Math.min(1.6 + (distance - 1) * 0.35, 2.6);

    gsap.killTweensOf(world.state);
    gsap.to(world.state, {
      progress: target,
      duration,
      ease: 'power3.inOut',
      onUpdate: updateProgressBar,
      onComplete: () => {
        animating = false;
        onEnter?.(target, sceneEls[target], from);
      },
    });
  }

  function intent(dir) {
    if (!enabled || animating) return;
    const consume = interceptors.get(index);
    if (consume && consume(dir)) return;
    goTo(index + dir);
  }

  // Wheel down / swipe up → next.  wheelSpeed:-1 flips the wheel to match touch.
  Observer.create({
    target: window,
    type: 'wheel,touch',
    wheelSpeed: -1,
    tolerance: 12,
    preventDefault: true,
    onUp: () => intent(1),
    onDown: () => intent(-1),
  });

  window.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'PageDown', ' '].includes(e.key)) (e.preventDefault(), intent(1));
    if (['ArrowUp', 'PageUp'].includes(e.key)) (e.preventDefault(), intent(-1));
    if (e.key === 'Home') goTo(0);
    if (e.key === 'End') goTo(count - 1);
  });
  window.addEventListener('resize', updateProgressBar);

  return {
    get index() {
      return index;
    },
    get animating() {
      return animating;
    },
    count,
    goTo,
    next: () => intent(1),
    prev: () => intent(-1),
    enable() {
      enabled = true;
      updateProgressBar();
    },
    disable() {
      enabled = false;
    },
    intercept(sceneIndex, fn) {
      interceptors.set(sceneIndex, fn);
    },
    onChange(fn) {
      listeners.add(fn);
    },
  };
}
