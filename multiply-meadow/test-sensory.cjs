const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {State, ZONES} = require('./sensory-state.js');
const fx = new State();
fx.reset(9);
assert.equal(fx.success(40, 1.8, 5, 10, 2), 'Sunset Ridge');
assert.equal(fx.pool.filter(p => p.life > 0).length, 30);
assert.ok(fx.pool.filter(p => p.life > 0).every(p => p.x === 10 && p.y === 3.8));
for (let i = 0; i < 400; i++) fx.update(1/60, i < 10 ? 1 : 0, 10);
assert.ok(Math.abs(fx.fov - 68) < .01);
assert.ok(Math.abs(fx.roll) < .001);
assert.equal(fx.pop, null);
assert.equal(fx.pool.filter(p => p.life > 0).length, 0);
fx.reset(19);
assert.equal(fx.success(50, 0, 10), 'Starlight Glade');
for (let i = 0; i < 600; i++) fx.update(1/60, 0, 10);
assert.ok(fx.night > .99);
assert.ok(fx.sky.every((v, i) => Math.abs(v - ZONES[2].sky[i]) < .001));
fx.wrong(); fx.update(.01, -1, 0);
assert.ok(fx.wobble > 1 && fx.wobble <= 1.2);
for (let i = 0; i < 5000; i++) {
  if (i % 3 === 0) fx.success(i, 0, i);
  fx.update(1/60, i % 3 - 1, i % 40);
  assert.ok(fx.fov >= 60 && fx.fov <= 68);
  assert.ok(Math.abs(fx.roll) <= Math.PI/72);
}
assert.equal(fx.pool.length, 90);
assert.ok(fx.pool.every(p => !p.life || [p.x,p.y,p.z,p.vx,p.vy,p.vz].every(Number.isFinite)));
fx.reset(0); fx.success(1, 0, 10, 0, 0, true);
for (let i = 0; i < 120; i++) fx.update(1/60, 1, 10, true);
assert.equal(fx.fov, 60); assert.equal(fx.roll, 0);
assert.equal(fx.celebrate, 0); assert.equal(fx.pool.filter(p => p.life).length, 0);

// Exercise actual audio scheduling, its resource cap and missing-API fallback.
const events = {}, docEvents = {}, nodes = [], frequencies = [];
const param = () => ({value: 0, setValueAtTime(f) { frequencies.push(f); }, exponentialRampToValueAtTime() {}});
class Node {
  constructor() { this.frequency = param(); this.gain = param(); this.Q = {}; nodes.push(this); }
  connect() {} disconnect() { this.disconnected = true; } start() {}
  stop(t) { this.stopAt = t; if (t === undefined) this.onended?.(); }
}
class Context {
  constructor() { this.state = 'suspended'; this.sampleRate = 44100; this.currentTime = 1; }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  createOscillator() { const n = new Node(); n.oscillator = true; return n; }
  createBufferSource() { return new Node(); }
  createBiquadFilter() { return new Node(); }
  createGain() { return new Node(); }
  createBuffer(_, n) { return {getChannelData: () => new Float32Array(n)}; }
}
const window = {AudioContext: Context, addEventListener: (n, cb) => events[n] = cb};
const document = {hidden: false, addEventListener: (n, cb) => docEvents[n] = cb};
vm.runInNewContext(fs.readFileSync(require.resolve('./sound-fx.js'), 'utf8'), {window, document, Math});
const sound = window.SoundFX;
assert.equal(sound.muted, true);
sound.correct(1); assert.equal(sound.voiceCount, 0);
events.pointerdown(); sound.setMuted(false);
let before = nodes.length; sound.correct(5);
assert.equal(nodes.slice(before).filter(n => n.oscillator).length, 7, 'triad plus four-note fanfare');
for (const n of nodes) if (n.stopAt !== undefined) n.onended?.();
frequencies.length = 0; sound.correct(99);
assert.ok(frequencies.includes(523.25 * 2), 'pitch stops at one octave');
for (let i = 0; i < 100; i++) sound.correct(i + 1);
assert.ok(sound.voiceCount <= 24);
sound.setMuted(true); assert.equal(sound.voiceCount, 0);
sound.setMuted(false); sound.lane(); assert.equal(sound.voiceCount, 2);
const voices = sound.voiceCount; sound.lane(); assert.equal(sound.voiceCount, voices, 'whoosh throttled');
document.hidden = true; docEvents.visibilitychange(); assert.equal(sound.voiceCount, 0);
console.log('Sensory transitions, motion limits, reduced motion, particle lifecycle and audio scheduling/caps passed');
