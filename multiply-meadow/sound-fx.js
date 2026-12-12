/* Native Web Audio only. One context, reusable noise, bounded short-lived voices. */
(() => {
  'use strict';
  let ctx, master, noise, lastLane = -Infinity, muted = true;
  const voices = new Set();
  function unlock() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = .18;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .18), ctx.sampleRate);
        const a = noise.getChannelData(0);
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') return ctx.resume().catch(() => {});
    } catch { /* Audio is optional, including on browsers without Web Audio. */ }
  }
  function stop() {
    for (const v of voices) { try { v.stop(); } catch {} }
    voices.clear();
  }
  function tone(f, t, d = .22, type = 'sine', gain = .12, end = f) {
    if (muted || !ctx || ctx.state !== 'running' || voices.size >= 24) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), filter = ctx.createBiquadFilter();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(end, t + d);
    filter.type = 'lowpass'; filter.frequency.value = 1800;
    o.connect(filter); filter.connect(g); g.connect(master);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    voices.add(o);
    o.onended = () => { voices.delete(o); o.disconnect(); filter.disconnect(); g.disconnect(); };
    o.start(t); o.stop(t + d + .02);
  }
  function correct(streak) {
    if (muted || !ctx) return;
    const t = ctx.currentTime, shift = 2 ** (Math.min(12, Math.max(0, streak - 1)) / 12);
    [523.25, 659.25, 783.99].forEach((f, i) => tone(f * shift, t + i * .06, .2, 'sine', .11));
    if (streak > 0 && streak % 5 === 0) {
      [261.63, 329.63, 392, 523.25].forEach((f, i) => tone(f, t + .2 + i * .025, .42, 'sawtooth', .035));
    }
  }
  function lane() {
    if (muted || !ctx || ctx.state !== 'running' || ctx.currentTime - lastLane < .08 || voices.size >= 23) return;
    lastLane = ctx.currentTime;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = .7;
    f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(250, t + .14);
    g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .15);
    s.connect(f); f.connect(g); g.connect(master); voices.add(s);
    s.onended = () => { voices.delete(s); s.disconnect(); f.disconnect(); g.disconnect(); };
    s.start(); s.stop(t + .17);
    tone(270, t, .14, 'sine', .04, 150);
  }
  function wrong() {
    if (!muted && ctx) {
      tone(155, ctx.currentTime, .28, 'triangle', .13, 65);
      tone(82, ctx.currentTime, .14, 'sine', .06, 55);
    }
  }
  async function preview() {
    await unlock();
    if (!muted && ctx?.state === 'running' && !document.hidden) correct(1);
  }
  function setMuted(value) {
    muted = !!value;
    if (muted) stop(); else unlock();
    return muted;
  }
  window.SoundFX = {unlock, correct, lane, wrong, preview, setMuted,
    get muted() { return muted; }, get voiceCount() { return voices.size; }};
  // Capture the first real gesture, including when mute was restored from a profile.
  window.addEventListener('pointerdown', unlock, {capture: true, passive: true});
  window.addEventListener('keydown', unlock, {capture: true});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stop(); ctx?.suspend().catch(() => {}); }
  });
})();
