(() => {
  'use strict';
  const R=OutpostRules,H=GateHost,S=H.scene;
  let raw;try{raw=JSON.parse(localStorage.getItem(R.KEY));}catch{}
  const save=R.load(raw,H.profiles(),H.activeIndex());
  let active=save.activeProfile,tab='gear',category='hat',previousFocus,wasPaused=false;
  const queue=[];let toastTimer;
  const dialog=document.createElement('dialog');dialog.id='outpost';dialog.setAttribute('aria-labelledby','outpost-title');
  document.body.append(dialog);
  const notification=document.createElement('div');notification.id='merit-toast';notification.setAttribute('role','status');notification.setAttribute('aria-live','polite');notification.hidden=true;document.body.append(notification);
  const shapes={
    hat:'<ellipse cx="40" cy="48" rx="29" ry="8"/><path d="M22 46 26 24 37 29 48 24 56 46Z"/><path d="M24 40h30"/>',
    bear:'<circle cx="23" cy="26" r="10"/><circle cx="57" cy="26" r="10"/><path d="M17 54V43a23 23 0 0 1 46 0v11Z"/><path d="M16 52h48v9H16Z"/>',
    lamp:'<path d="M13 33h54v17H13Z"/><circle cx="40" cy="41" r="15"/><circle cx="40" cy="41" r="7" fill="#fff6c8"/><path d="m40 9 0-5m23 18 5-4M17 22l-5-4"/>',
    crown:'<path d="M14 26 28 38 40 16 52 38 66 26 60 60H20Z"/><path d="M20 51h40"/><circle cx="40" cy="44" r="4" fill="#7cd8ed"/>',
    pine:'<path d="m40 12-17 23h9L18 53h17v13h10V53h17L48 35h9Z"/>',
    spark:'<path d="m40 9 8 22 23 9-23 8-8 23-9-23-22-8 22-9Z"/><circle cx="65" cy="15" r="3"/>',
    firefly:'<ellipse cx="28" cy="34" rx="13" ry="9" transform="rotate(25 28 34)"/><ellipse cx="52" cy="34" rx="13" ry="9" transform="rotate(-25 52 34)"/><ellipse cx="40" cy="48" rx="10" ry="16"/><path d="m35 29-5-10m15 10 5-10"/>',
    bolt:'<path d="M43 8 20 44h18l-3 28 25-39H42Z"/>',
    otter:'<ellipse cx="42" cy="48" rx="23" ry="15"/><circle cx="29" cy="30" r="14"/><circle cx="19" cy="20" r="5"/><circle cx="39" cy="20" r="5"/><path d="M62 47q18-5 6 14L52 60"/><path d="M20 33h18"/><circle cx="25" cy="27" r="2" fill="#13273c"/><circle cx="34" cy="27" r="2" fill="#13273c"/>',
    badger:'<ellipse cx="42" cy="48" rx="25" ry="17"/><path d="m13 37 8-20 17-4 15 15-7 22-19 3Z"/><path d="m26 17 0 25m14-22-6 26" stroke="#15263b" stroke-width="7"/>',
    eagle:'<path d="m40 37-29-17 7 26 22 8 22-8 7-26Z"/><path d="M30 39V24l10-9 10 9v20L40 59Z"/><path d="m49 25 14 7-14 3" fill="#ffdc77"/><path d="m33 56-4 11 11-4 11 4-4-11"/>',
    owl:'<path d="m19 18 14 8h14l14-8v27a21 21 0 0 1-42 0Z"/><circle cx="30" cy="40" r="9" fill="#fff3d2"/><circle cx="50" cy="40" r="9" fill="#fff3d2"/><path d="m35 51 5 6 5-6"/><circle cx="30" cy="40" r="3" fill="#14273c"/><circle cx="50" cy="40" r="3" fill="#14273c"/>'
  };
  function art(icon,color,badge=false){return '<svg viewBox="0 0 80 80" aria-hidden="true" class="outpost-art '+(badge?'badge-art':'')+'">'+(badge?'<path d="m24 60-6 18 22-9 22 9-6-18" fill="#265a96"/><path d="M40 3 70 20v28L40 68 10 48V20Z" fill="#173752" stroke="'+color+'" stroke-width="3"/>':'<circle cx="40" cy="40" r="37" fill="#102c43"/>')+'<g fill="'+color+'" stroke="'+color+'" stroke-width="2" stroke-linejoin="round" transform="'+(badge?'translate(12 10) scale(.7)':'')+'">'+shapes[icon]+'</g></svg>';}
  function current(){return save.players[active];}
  function persist(){
    save.activeProfile=active;
    try{localStorage.setItem(R.KEY,JSON.stringify(R.snapshot(save)));}catch{notify('Progress cannot save in this browser. Keep this tab open and export a backup.');}
  }
  function notify(text){notification.textContent=text;notification.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{notification.hidden=true;nextToast();},3200);}
  function nextToast(){if(!queue.length)return;const id=queue.shift(),b=R.BADGES.find(b=>b.id===id);notification.innerHTML=art(b.icon,b.color,true)+'<span><small>MERIT BADGE EARNED</small><strong>'+b.name+'</strong></span>';notification.hidden=false;SoundFX.correct(5);clearTimeout(toastTimer);toastTimer=setTimeout(()=>{notification.hidden=true;nextToast();},3200);}
  function sync(){
    const slot=H.activeIndex(),p=H.profile();
    if(slot!==active){active=slot;p.coins=current().goldBalance;queue.length=0;notification.hidden=true;clearTimeout(toastTimer);}
    R.wallet(current(),p.coins);p.trail.gateCorrectTotal=current().correctGates;
    S.outpostGear={...current().equippedGear};
    const unlocked=R.badges(current());queue.push(...unlocked);if(unlocked.length&&notification.hidden)nextToast();
    persist();
    document.querySelectorAll('[data-trail-wallet]').forEach(el=>el.textContent=current().goldBalance.toLocaleString());
  }
  function render(){
    const s=current(),names={hat:'Headgear',trailEffect:'Footsteps',companion:'Companions'};
    dialog.innerHTML='<div class="outpost-panel"><div class="outpost-heading"><div><small>RIVENDELL TRAILBLAZERS</small><h2 id="outpost-title">Camp Outpost ⛺</h2></div><button id="outpost-close" aria-label="Close Outpost">✕</button></div><div class="outpost-wallet"><span>✦ <b>'+s.goldBalance.toLocaleString()+'</b> Trail Gold</span><small>'+s.totalGold.toLocaleString()+' earned over time</small></div><div class="outpost-tabs" role="tablist" aria-label="Outpost"><button role="tab" id="gear-tab" aria-selected="'+(tab==='gear')+'" aria-controls="outpost-content" tabindex="'+(tab==='gear'?0:-1)+'">Gear & friends</button><button role="tab" id="badges-tab" aria-selected="'+(tab==='badges')+'" aria-controls="outpost-content" tabindex="'+(tab==='badges'?0:-1)+'">Merit Badges 🏅</button></div><div class="outpost-scroll" id="outpost-content" role="tabpanel" aria-labelledby="'+(tab==='gear'?'gear-tab':'badges-tab')+'">'+(tab==='gear'?'<p class="outpost-intro">Make this trail yours. Buy once, equip anytime.</p><div class="outpost-categories" role="group" aria-label="Gear category">'+Object.entries(names).map(([k,n])=>'<button data-category="'+k+'" aria-pressed="'+(category===k)+'">'+n+'</button>').join('')+'</div><div class="outpost-grid">'+R.ITEMS.filter(i=>i.slot===category).map(i=>{const owned=s.unlockedItems.includes(i.id),equipped=s.equippedGear[i.slot]===i.id;return '<article class="outpost-card '+(equipped?'equipped':'')+'">'+art(i.icon,i.color)+'<h3>'+i.name+'</h3><p>'+i.detail+'</p><span class="item-price">'+(owned?'✓ Owned':'✦ '+i.cost.toLocaleString())+'</span><button data-item="'+i.id+'" '+(equipped||!owned&&s.goldBalance<i.cost?'disabled':'')+'>'+(equipped?'Equipped':owned?'Equip':'Buy & equip')+'</button>'+(!owned&&s.goldBalance<i.cost?'<small>'+ (i.cost-s.goldBalance)+' more gold to go</small>':'')+'</article>';}).join('')+'</div>'+(category!=='trailEffect'?'<button class="outpost-unequip" data-remove="'+category+'">Use '+(category==='hat'?'original headgear':'no companion')+'</button>':'')+'<p class="outpost-note">Close the Outpost to see your gear on the trail. Gold comes from correct gates, daily practice and campfire logs.</p>':'<p class="outpost-intro">'+s.badges.length+' / 5 earned. Little practice adds up.</p><div class="badge-grid">'+R.BADGES.map(b=>{const owned=s.badges.includes(b.id),[n,goal]=R.badgeProgress(s,b.id);return '<article class="merit-card '+(owned?'earned':'locked')+'">'+art(b.icon,b.color,true)+'<div><h3>'+b.name+(owned?' ✓':'')+'</h3><p>'+b.goal+'</p><progress value="'+n+'" max="'+goal+'" aria-label="'+b.name+' progress"></progress><small>'+(owned?'Earned!':n+' / '+goal)+'</small></div></article>';}).join('')+'</div>')+'</div><div class="outpost-bottom">Run. Remember. Make it yours. <b>v2.2.1</b></div></div>';
    dialog.querySelector('#outpost-close').onclick=close;
    dialog.querySelector('#gear-tab').onclick=()=>{tab='gear';render();dialog.querySelector('#gear-tab').focus();};
    dialog.querySelector('#badges-tab').onclick=()=>{tab='badges';render();dialog.querySelector('#badges-tab').focus();};
    dialog.querySelectorAll('[role=tab]').forEach(t=>t.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();tab=e.key==='Home'?'gear':e.key==='End'?'badges':tab==='gear'?'badges':'gear';render();dialog.querySelector(tab==='gear'?'#gear-tab':'#badges-tab').focus();}});
    dialog.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{category=b.dataset.category;render();dialog.querySelector('[data-category="'+category+'"]').focus();});
    dialog.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>{
      const item=R.ITEMS.find(i=>i.id===b.dataset.item);
      if(!R.buy(s,item.id)){notify('Keep exploring! More gold is on the trail.');return;}
      R.equip(s,item.slot,item.id);H.profile().coins=s.goldBalance;H.save();render();dialog.querySelector('[data-category="'+category+'"]').focus();
    });
    dialog.querySelector('[data-remove]')?.addEventListener('click',()=>{R.equip(s,category,null);H.save();render();});
  }
  function open(section){
    if(dialog.open)return;if(section==='badges'||section==='gear')tab=section;
    previousFocus=document.activeElement;wasPaused=S.paused;
    window.MathGates?.hold('outpost',true);S.paused=true;
    document.body.classList.add('outpost-open');sync();render();dialog.showModal();dialog.querySelector('#outpost-close').focus();
  }
  function close(){dialog.close();}
  dialog.addEventListener('close',()=>{document.body.classList.remove('outpost-open');S.paused=wasPaused;S.resumeFrame=true;window.MathGates?.hold('outpost',false);previousFocus?.focus();});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)close();}});
  window.CampOutpost={open,close,sync,current,art,
    correct(a,b,streak){R.recall(current(),a,b,streak);},
    reachedNight(){current().reachedNight=true;},
    replace(slot,profile,backup){save.players[slot]=R.normalize(backup,profile);if(slot===active)profile.coins=current().goldBalance;sync();},
    checkpoint(){H.save();},
    addGold(n){H.profile().coins+=n;H.save();},
    notify
  };
  H.profile().coins=current().goldBalance;
  document.querySelector('#outpost-button').onclick=open;
  H.save();
})();

