import * as THREE from 'three';

export const isMobile = matchMedia('(max-width: 767px)').matches || matchMedia('(pointer: coarse)').matches;
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Creates the WebGL renderer, camera and the main loop.
 * Subscribers registered with onTick(fn) receive (time, delta) every frame.
 */
export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const camera = new THREE.PerspectiveCamera(isMobile ? 60 : 45, window.innerWidth / window.innerHeight, 0.1, 400);
  const scene = new THREE.Scene();

  // Normalised pointer (-1..1), smoothed for parallax
  const mouse = { x: 0, y: 0, sx: 0, sy: 0, px: 0, py: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    mouse.px = e.clientX;
    mouse.py = e.clientY;
  });

  const ticks = new Set();
  const onTick = (fn) => (ticks.add(fn), () => ticks.delete(fn));

  const resizers = new Set();
  const onResize = (fn) => resizers.add(fn);
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    resizers.forEach((fn) => fn(w, h));
  });

  // FPS readout
  const fpsEl = document.getElementById('fps');
  let frames = 0;
  let fpsTime = performance.now();

  const clock = new THREE.Clock();
  let running = false;
  let raf = 0;

  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 1 / 20);
    const t = clock.elapsedTime;
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 4);
    mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 4);
    ticks.forEach((fn) => fn(t, dt));
    renderer.render(scene, camera);

    frames++;
    const now = performance.now();
    if (now - fpsTime > 500) {
      if (fpsEl) fpsEl.textContent = `${Math.round((frames * 1000) / (now - fpsTime))} FPS`;
      frames = 0;
      fpsTime = now;
    }
  }

  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    loop();
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  // Pause rendering when the tab is hidden
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  return { renderer, camera, scene, mouse, onTick, onResize, start, stop };
}
