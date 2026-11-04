// Exercise the GPU path even when the QA browser only offers Canvas2D.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const {State} = require('./sensory-state.js');
let bound, vertices = 0, uploads = 0, creates = 0, depthWrite = true, lampStrength = 0;
const gl = new Proxy({
  createBuffer: () => { creates++; return {bytes: 0}; },
  bindBuffer: (_, b) => { bound = b; },
  bufferData: (_, a) => { bound.bytes = typeof a === 'number' ? a : a.byteLength; },
  bufferSubData: (_, offset, a) => { assert.ok(offset + a.byteLength <= bound.bytes); uploads++; },
  createShader: () => ({}), createProgram: () => ({}), getShaderParameter: () => true,
  getProgramParameter: () => true, getUniformLocation: (_, n) => n, getAttribLocation: () => 0,
  uniformMatrix4fv: (_, __, a) => assert.ok(Array.from(a).every(Number.isFinite)),
  uniform3fv: (_, a) => assert.ok(Array.from(a).every(Number.isFinite)),
  uniform1f: (name, value) => { if (name === 'lampStrength') lampStrength = value; },
  drawArrays: (_, __, n) => { assert.ok(n * 36 <= bound.bytes); vertices += n; },
  depthMask: value => { depthWrite = value; }
}, {get: (o, k) => k in o ? o[k] : /^[A-Z_]+$/.test(k) ? 1 : () => {}});
const window = {addEventListener() {}, devicePixelRatio: 2};
const canvas = {getContext: () => gl, getBoundingClientRect: () => ({width: 390,height: 760}),
  clientWidth: 390, addEventListener() {}};
vm.runInNewContext(fs.readFileSync(require.resolve('./trail-scene.js'), 'utf8'), {
  window, document: {}, matchMedia: () => ({matches: false}), performance,
  requestAnimationFrame: () => 0, Float32Array, Math
});
const scene = new window.TrailScene(canvas);
assert.ok(scene.world.chunks.length > 20);
scene.setState('question'); scene.z = 120;
scene.sensory = new State(); scene.sensory.reset(19);
scene.renderSensory = scene.renderJuice;
scene.render();
assert.ok(vertices < scene.world.n / 2, 'nearby chunks submit substantially less than the full course');
const allocations = creates;
scene.sensory.success(scene.z, 0, 10);
for (let i = 0; i < 100; i++) {
  scene.sensory.update(1/60, i < 15 ? 1 : 0, 10);
  scene.clock += 1/60; scene.render();
  assert.equal(depthWrite, true, 'transparent effects restore depth writes');
}
assert.equal(creates, allocations, 'particle buffer allocated once, not each frame');
assert.ok(uploads > 1);
scene.outpostGear={hat:'headlamp',trailEffect:'golden-sparks',companion:'golden-eagle'};
scene.sensory.reset(0);scene.render();assert.equal(lampStrength,0);
scene.sensory.reset(20);scene.render();assert.equal(lampStrength,2.8,'equipped headlamp lights the night');
scene.outpostGear.hat=null;scene.render();assert.equal(lampStrength,0,'unequipping removes surface light');
console.log('GPU course culling, transforms, transparency and reusable particle-buffer bounds passed');
