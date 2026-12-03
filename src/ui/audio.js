/**
 * Synthesised audio — no files.
 *  - ambient: two detuned saws through a slowly-swept low-pass + a soft sub
 *  - hover:   tiny high sine blip
 *  - click:   short pitched-down blip
 * Off by default; the AudioContext is created on the first toggle (user gesture).
 */
export function createAudio() {
  const btn = document.getElementById('audio-btn');
  let ctx = null;
  let master = null;
  let fx = null;
  let enabled = false;

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Ambient pad
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 4;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.05;
    filter.connect(padGain).connect(master);

    for (const [freq, type, detune] of [
      [55, 'sawtooth', -7],
      [55, 'sawtooth', 7],
      [82.41, 'triangle', 0],
      [27.5, 'sine', 0],
    ]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      o.detune.value = detune;
      o.connect(filter);
      o.start();
    }
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.05;
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    // UI effects bus
    fx = ctx.createGain();
    fx.gain.value = 0.12;
    fx.connect(master);
  }

  function blip(freq, endFreq, dur, gain = 1) {
    if (!enabled || !ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(fx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function setEnabled(on) {
    if (!ctx) init();
    enabled = on;
    ctx.resume();
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(on ? 1 : 0, t, 0.4);
    btn.setAttribute('aria-pressed', String(on));
  }

  btn.addEventListener('click', () => setEnabled(!enabled));

  let lastHover = 0;
  return {
    hover() {
      const now = performance.now();
      if (now - lastHover < 60) return;
      lastHover = now;
      blip(2400 + Math.random() * 600, 1800, 0.05, 0.5);
    },
    click: () => blip(900, 300, 0.12, 0.9),
    whoosh: () => blip(220, 80, 0.5, 0.6),
  };
}
