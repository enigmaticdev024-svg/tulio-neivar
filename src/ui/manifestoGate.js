import gsap from 'gsap';
import { reducedMotion } from '../core/renderer.js';

/**
 * Manifesto scene controller.
 *  forward intents  → reveal statements one by one, then charge the ring gate;
 *                     a full ring releases navigation to the next scene.
 *  backward intents → step back through statements, then leave upward.
 * A short cooldown per step stops trackpad momentum from skipping statements.
 * The charge drains when the user stops scrolling.
 */
export function createManifestoGate({ manager, sceneIndex, sceneEl, station }) {
  const items = [...sceneEl.querySelectorAll('.manifesto__item')];
  const gate = document.getElementById('gate');
  const fill = document.getElementById('gate-fill');
  const total = items.length;

  let step = -1;
  let charge = 0;
  let cooldownUntil = 0;
  let lastChargeAt = 0;
  let active = false;
  const COOLDOWN = reducedMotion ? 350 : 850;
  const CHARGE_PER_INTENT = 0.12;

  function renderCharge() {
    fill.style.strokeDashoffset = String(1 - charge);
    station?.setCharge(charge);
  }

  function showStep(i, dir) {
    const prev = items[step];
    step = i;
    const next = items[step];
    if (prev && prev !== next) {
      gsap.to(prev, { autoAlpha: 0, y: -30 * dir, duration: 0.5, ease: 'power2.in' });
    }
    if (next) {
      const num = next.querySelector('.manifesto__num');
      const text = next.querySelector('.manifesto__text');
      gsap.set(next, { autoAlpha: 1, y: 0 });
      gsap.fromTo(text, { opacity: 0, y: 40 * dir, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', delay: 0.2 });
      gsap.fromTo(num, { opacity: 0 }, { keyframes: { opacity: [0, 0.5, 0.1, 0.5] }, duration: 0.5, delay: 0.1 });
    }
    station?.setStep(step, total);
    gsap.to(gate, { opacity: step === total - 1 ? 1 : 0, duration: 0.6, delay: step === total - 1 ? 0.6 : 0 });
  }

  // Drain the charge when idle
  gsap.ticker.add((time, deltaMs) => {
    if (!active || charge <= 0 || performance.now() - lastChargeAt < 400) return;
    charge = Math.max(0, charge - (deltaMs / 1000) * 0.35);
    renderCharge();
  });

  manager.intercept(sceneIndex, (dir) => {
    const now = performance.now();
    if (dir > 0) {
      if (step < total - 1) {
        if (now < cooldownUntil) return true;
        cooldownUntil = now + COOLDOWN;
        showStep(step + 1, 1);
        return true;
      }
      // Last statement: charge the ring
      if (now < cooldownUntil) return true;
      charge = Math.min(1, charge + CHARGE_PER_INTENT);
      lastChargeAt = now;
      cooldownUntil = now + 60; // small debounce, keeps wheel bursts proportional
      renderCharge();
      if (charge >= 1) return false; // released → manager moves on
      return true;
    }
    // Backward
    if (charge > 0) {
      charge = 0;
      renderCharge();
    }
    if (step > 0) {
      if (now < cooldownUntil) return true;
      cooldownUntil = now + COOLDOWN;
      showStep(step - 1, -1);
      return true;
    }
    return false;
  });

  return {
    /** Called when the camera arrives. Coming from below shows the last statement. */
    enter(fromIndex) {
      active = true;
      charge = 0;
      renderCharge();
      cooldownUntil = performance.now() + 300;
      showStep(fromIndex > sceneIndex ? total - 1 : 0, fromIndex > sceneIndex ? -1 : 1);
    },
    leave() {
      active = false;
      gsap.to(gate, { opacity: 0, duration: 0.4 });
      gsap.to(items, { autoAlpha: 0, duration: 0.35 });
      step = -1;
      charge = 0;
      renderCharge();
    },
  };
}
