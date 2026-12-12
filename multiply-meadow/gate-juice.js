/* Sensory feedback adapter. Never changes a fact, answer, score or travel speed. */
(() => {
  'use strict';
  const H = window.GateHost;
  const syncSound = () => {
    const muted = !H.profile().sound;
    SoundFX.setMuted(muted);
    for (const button of document.querySelectorAll('#audio, #gate-mute, [data-trail-sound]')) {
      button.textContent = button.hasAttribute('data-trail-sound') ? (muted ? 'Sound off' : 'Sound on') : (muted ? '♪ Off' : '♫ On');
      button.setAttribute('aria-label', muted ? 'Turn sounds on' : 'Turn sounds off');
      button.setAttribute('aria-pressed', String(!muted));
    }
  };
  const toggleSound = () => {
    H.profile().sound = !H.profile().sound;
    H.save();
    syncSound();
    if (H.profile().sound) SoundFX.preview();
  };
  window.TrailSound = {sync: syncSound, toggle: toggleSound};
  document.querySelector('#audio').onclick = toggleSound;
  document.querySelector('#profile').addEventListener('change', syncSound);
  syncSound();

  window.GateJuice = class {
    constructor(scene) { this.scene = scene; this.state = new TrailSensory.State(); }
    start(profile) {
      const S = this.scene;
      this.state.reset(profile.trail.gateCorrectTotal || 0);
      this.pendingZone=null;
      if(window.CampOutpost?.current().pendingBoss){this.pendingZone=this.state.zone;this.state.zone=(this.state.zone+2)%3;for(const k of ['sky','sun','shade'])this.state[k]=[...TrailSensory.ZONES[this.state.zone][k]];this.state.night=this.state.zone===2?1:0;}
      S.sensory = this.state;
      S.renderSensory = S.renderJuice;
      this.root = document.createElement('div');
      this.root.className = 'trail-juice';
      this.root.innerHTML = '<div class="speed-lines" aria-hidden="true">' +
        Array.from({length: 12}, (_, i) => '<i style="--i:' + i + '"></i>').join('') +
        '</div><div class="biome-toast" role="status" aria-live="polite" hidden></div>' +
        '<div class="score-popup" aria-hidden="true" hidden></div>';
      document.body.append(this.root);
      this.lines = this.root.querySelector('.speed-lines');
      this.toast = this.root.querySelector('.biome-toast');
      this.popup = this.root.querySelector('.score-popup');
      this.popupLife = this.toastLife = 0;
      S.onSensoryProjection = (vp, path, hill) => {
        if (!this.popupLife) return;
        const x = path(S.z) + S.x, y = hill(S.z) + 3.0, z = S.z;
        const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
        if (w < .1) return;
        const r = S.canvas.getBoundingClientRect(), age = 1 - this.popupLife / .9;
        this.popup.style.left = r.left + ((vp[0]*x + vp[4]*y + vp[8]*z + vp[12]) / w * .5 + .5) * r.width + 'px';
        this.popup.style.top = r.top + (-(vp[1]*x + vp[5]*y + vp[9]*z + vp[13]) / w * .5 + .5) * r.height + 'px';
        this.popup.style.transform = 'translate(-50%,calc(-100% - ' + age * (S.reduced ? 0 : 55) + 'px))';
        this.popup.style.opacity = Math.min(1, this.popupLife / .25);
      };
      document.querySelector('#gate-mute').onclick = toggleSound;
      syncSound();
      this.announce('Entering ' + TrailSensory.ZONES[this.state.zone].name + '…');
    }
    update(dt, lane, streak) {
      this.state.update(dt, lane, streak, this.scene.reduced);
      const level = streak;
      this.lines.dataset.level = !this.scene.reduced && level >= 3 ? (level >= 5 ? 'fast' : 'steady') : '';
      this.popupLife = Math.max(0, this.popupLife - dt);
      this.toastLife = Math.max(0, this.toastLife - dt);
      this.popup.hidden = !this.popupLife;
      this.toast.hidden = !this.toastLife;
    }
    correct(z, x, streak, points, deferBiome=false) {
      const S = this.scene;
      const previousZone=this.state.zone;
      const zone = this.state.success(z, x, streak, (S.routePath?.(z) || 0) + x, S.routeHill?.(z) || 0, S.reduced);
      H.profile().trail.gateCorrectTotal = this.state.total;
      this.popup.textContent = '+' + points + ' pts · +3 ✦ (' + TrailSensory.multiplier(streak) + 'x Streak!)';
      this.popupLife = .9;
      this.popup.hidden = false;
      if(deferBiome&&zone){this.pendingZone=this.state.zone;this.state.zone=previousZone;}
      else if (zone) this.announce('Entering ' + zone + '…');
      else if (streak % 5 === 0) this.announce('✦ ' + streak + ' in a row! Trailblazer!');
      SoundFX.correct(streak);
    }
    finishBiome() {
      if(this.pendingZone!==null){this.state.zone=this.pendingZone;this.pendingZone=null;}
      if(this.state.zone===2)window.CampOutpost?.reachedNight();
      this.announce('Entering '+TrailSensory.ZONES[this.state.zone].name+'… Campfire shield!');
    }
    wrong() { this.state.wrong(); this.popupLife = 0; SoundFX.wrong(); }
    announce(text) { this.toast.textContent = text; this.toastLife = 3; this.toast.hidden = false; }
    pause(paused) { this.lines.classList.toggle('paused', paused); }
    stop() {
      this.root?.remove();
      this.scene.sensory = this.scene.renderSensory = this.scene.onSensoryProjection = null;
    }
  };
})();
