/* The 12-second fact clock uses the same paused game clock, never a wall-clock timer. Word problems hold that clock. */
(() => {
  'use strict';
  const R=OutpostRules;
  window.CampfireRound=class {
    constructor(scene,juice,done){this.scene=scene;this.juice=juice;this.done=done;this.active=false;}
    start(mode,operation){
      const state=CampOutpost.current(),round=R.startBoss(state);if(!round)return false;
      this.active=true;this.drawKey=null;this.mode=mode;this.operation=operation||window.MathGates?.operation||'mul';this.finale=0;this.savedAt=Math.ceil(round.remaining);
      const S=this.scene;S.speed=0;S.gateSet=null;S.bonfire={z:S.z+7,logs:round.logs,throwTime:0,finale:0};
      document.body.classList.add('campfire-playing');
      this.root=document.createElement('section');this.root.className='campfire-hud';this.root.setAttribute('aria-label','Build the Bonfire bonus round');
      this.root.innerHTML='<div class="campfire-title"><small>CAMPFIRE BOSS · BONUS ROUND</small><h2>Build the Bonfire!</h2><p>Two story questions first, then tap the right log. Each log adds <b>50 ✦</b>!</p><div class="fire-meter"><strong id="fire-time"></strong><span id="fire-logs"></span></div></div><div class="log-stage"><p id="fire-equation" aria-live="polite"></p><div class="log-buttons">'+['A','B','C'].map((c,i)=>'<button data-log="'+i+'"><small>Log '+c+'</small><b></b></button>').join('')+'</div><p id="fire-feedback" role="status">Keep the campfire glowing!</p></div>';
      document.body.append(this.root);
      this.root.querySelectorAll('[data-log]').forEach(b=>b.onclick=()=>this.answer(+b.dataset.log));
      if(!round.prompt&&round.remaining>0&&round.logs<5)this.prompt();
      this.draw();CampOutpost.checkpoint();return true;
    }
    prompt(){
      const round=CampOutpost.current().campfire;
      // A separate bonus deck leaves the normal gate retry queue untouched.
      const fact=GateMath.nextCampfirePrompt({mode:this.mode,operation:this.operation,previous:this.previous,wordCount:round.wordCount||0});
      this.previous=fact.a+'x'+fact.b;
      round.prompt=fact.op==='div'
        ?{op:'div',a:fact.a,b:fact.b,dividend:fact.dividend,correct:fact.correct,values:fact.values,subject:fact.subject,item:fact.item}
        :{op:'mul',a:fact.a,b:fact.b,correct:fact.correct,values:fact.values,subject:fact.subject,item:fact.item};
      if(fact.story)round.prompt.story=fact.story;
      CampOutpost.checkpoint();
    }
    draw(){
      const r=CampOutpost.current().campfire;if(!r||!this.root)return;
      const key=[Math.ceil(r.remaining),r.logs,!!this.finale,r.cooldown>0,JSON.stringify(r.prompt)].join('|');if(key===this.drawKey)return;this.drawKey=key;
      const p=r.prompt,story=!!(p&&p.story)&&!this.finale;
      this.root.classList.toggle('word-problem',story);
      this.root.querySelector('#fire-time').textContent=this.finale?'WHOOSH!':story?'Take your time':Math.ceil(r.remaining)+'s';
      this.root.querySelector('#fire-logs').textContent='🪵 '+r.logs+' / 5 logs';
      this.root.querySelector('#fire-equation').textContent=this.finale?'Bonfire boost!':p?(p.story|| (p.op==='div'?(p.dividend||p.a*p.b)+' ÷ '+p.a+' = ?':p.a+' × '+p.b+' = ?')):'Nice work, explorer!';
      this.root.querySelectorAll('[data-log]').forEach((button,i)=>{
        button.disabled=!!this.finale||!p||r.cooldown>0;
        button.querySelector('b').textContent=p?p.values[i]:'✦';
        button.setAttribute('aria-label','Log '+['A','B','C'][i]+(p?': '+p.values[i]:''));
      });
    }
    answer(index){
      if(!this.active||this.finale||window.MathGates?.isPaused())return;
      const state=CampOutpost.current(),res=R.bossAnswer(state,index);if(!res)return;
      const b=this.scene.bonfire;b.logs=state.campfire.logs;
      if(res.story){
        const subject=res.subject||(res.op==='div'?'Division':'Multiplication');
        const item=res.item||(res.op==='div'?((res.dividend||res.a*res.b)+' ÷ '+res.a):(Math.min(res.a,res.b)+' × '+Math.max(res.a,res.b)));
        window.recordFamilyAnswer?.(subject,item,res.ok);
      }
      if(res.ok){b.throwTime=.5;CampOutpost.addGold(res.gold);SoundFX.correct(1);}
      else{SoundFX.wrong();CampOutpost.checkpoint();}
      this.root.querySelector('#fire-feedback').textContent=res.ok?'+50 ✦! Another log on the fire!':'Trail Tip: '+(res.tip||(res.a+' × '+res.b+' = '+res.a*res.b))+'!';
      this.draw();
    }
    update(dt){
      if(!this.active)return;
      const S=this.scene,state=CampOutpost.current();S.speed=0;S.x+=(0-S.x)*(1-Math.exp(-7*dt));
      if(S.bonfire)S.bonfire.throwTime=Math.max(0,S.bonfire.throwTime-dt);
      if(this.finale){
        this.finale=Math.max(0,this.finale-dt);S.bonfire.finale=1;
        if(!this.finale){R.finishBoss(state);this.cancel();S.shieldTime=4;this.juice.finishBiome();CampOutpost.checkpoint();this.done();}
        return;
      }
      if(R.tickBoss(state,dt)){
        this.finale=1.3;S.bonfire.finale=1;SoundFX.correct(15);
        this.root.querySelector('#fire-feedback').textContent='Campfire shield! A little speed boost, with protection from your next vine snag.';
        const z=S.bonfire.z,x=S.routePath?.(z)||0,y=S.routeHill?.(z)||0;
        if(!S.reduced)for(const p of this.juice.state.pool){Object.assign(p,{life:1.6,x,y:y+1,z,vx:(Math.random()-.5)*10,vy:3+Math.random()*7,vz:(Math.random()-.5)*8,kind:1});}
        CampOutpost.checkpoint();this.draw();return;
      }
      const r=state.campfire;
      if(!r.prompt&&r.cooldown<=0)this.prompt();
      if(Math.ceil(r.remaining)!==this.savedAt){this.savedAt=Math.ceil(r.remaining);CampOutpost.checkpoint();}
      this.draw();
    }
    cancel(){this.active=false;this.root?.remove();this.root=null;this.scene.bonfire=null;document.body.classList.remove('campfire-playing');}
  };
})();
