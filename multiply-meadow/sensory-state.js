/* Bounded animation state, independent of DOM, renderer and audio. */
(function (root) {
  'use strict';
  const mix = (a, b, t) => a + (b - a) * t;
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
  const ZONES = [
    {name: 'Morning Meadow', sky: hex('#a8d8ed'), sun: [1.15, 1.12, .97], shade: [.53, .67, .56]},
    {name: 'Sunset Ridge', sky: hex('#bc8aab'), sun: [1.24, .87, .55], shade: [.45, .35, .58]},
    {name: 'Starlight Glade', sky: hex('#172944'), sun: [.65, .68, .91], shade: [.19, .23, .39]}
  ];
  const multiplier = streak => Math.min(10, 1 + Math.floor(streak / 3));
  class State {
    constructor() {
      this.pool = Array.from({length: 90}, () => ({life: 0}));
      this.reset(0);
    }
    reset(total) {
      this.total = Math.max(0, Math.floor(Number(total) || 0));
      this.zone = Math.floor(this.total / 10) % ZONES.length;
      for (const k of ['sky', 'sun', 'shade']) this[k] = [...ZONES[this.zone][k]];
      this.roll = this.rollTarget = this.rollTime = 0;
      this.fov = 60;
      this.celebrate = this.wobble = 0;
      this.pop = null;
      this.lastLane = 0;
      this.night = this.zone === 2 ? 1 : 0;
      this.pool.forEach(p => p.life = 0);
    }
    update(dt, lane, streak, reduced = false) {
      dt = Math.max(0, Math.min(dt, 1));
      if (lane !== this.lastLane) {
        this.rollTarget = Math.sign(lane - this.lastLane) * Math.PI / 72; // 2.5 degrees
        this.rollTime = .32;
        this.lastLane = lane;
      }
      this.rollTime = Math.max(0, this.rollTime - dt);
      const t = 1 - Math.exp(-7 * dt);
      this.roll = mix(this.roll, !reduced && this.rollTime ? this.rollTarget : 0, t);
      const m = streak;
      this.fov = mix(this.fov, reduced ? 60 : m >= 10 ? 68 : m >= 5 ? 66 : m >= 3 ? 63 : 60, t);
      this.night = mix(this.night, this.zone === 2 ? 1 : 0, t * .45);
      for (let i = 0; i < 3; i++) for (const k of ['sky', 'sun', 'shade']) {
        this[k][i] = mix(this[k][i], ZONES[this.zone][k][i], t * .45);
      }
      this.celebrate = Math.max(0, this.celebrate - dt);
      this.wobble = Math.max(0, this.wobble - dt);
      if (this.pop) {
        this.pop.age += dt;
        if (this.pop.age >= .45) this.pop = null;
      }
      for (const p of this.pool) if (p.life > 0) {
        p.life = Math.max(0, p.life - dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 5 * dt;
      }
    }
    success(z, laneX, streak, worldX = laneX, groundY = 0, reduced = false) {
      this.total++;
      const prior = this.zone;
      this.zone = Math.floor(this.total / 10) % ZONES.length;
      this.celebrate = reduced ? 0 : 1;
      this.spin = streak % 5 === 0;
      this.pop = reduced ? null : {z, x: laneX, age: 0};
      let n = 0;
      if (!reduced) for (const p of this.pool) {
        if (p.life > 0) continue;
        Object.assign(p, {life: 1.1, x: worldX, y: groundY + 1.8, z,
          vx: (Math.random() - .5) * 6, vy: 2 + Math.random() * 3,
          vz: (Math.random() - .5) * 5, kind: n % 3});
        if (++n === 30) break;
      }
      return prior !== this.zone ? ZONES[this.zone].name : null;
    }
    wrong() { this.wobble = 1.2; this.rollTime = 0; }
  }
  const api = {State, ZONES, multiplier};
  root.TrailSensory = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
