(() => {
  'use strict';
  const G=GateMath,H=GateHost,S=H.scene,juice=new GateJuice(S),holds=new Set();
  let active=false,paused=false,completed=false,deck,fact,mode=localStorage.getItem('gate-mode')||'warm';
  let operation=G.operationOf(localStorage.getItem('gate-operation')||'mul');
  let streak=0,count=0,score=0,recover=0,gateZ=0,speed=10,travel=0,lastZ=0,protectedRecovery=false,pace,runDialog=null,correctCount=0,bestStreak=0; 
  let chosenLane=null,skippedCount=0;
  const isPaused=()=>paused||holds.size>0;
  const boss=new CampfireRound(S,juice,()=>{lastZ=S.z;if(count>=18)complete();else spawn();});
  if(!G.MODES[mode])mode='warm';
  const selector=document.createElement('div');selector.className='gate-selector';
  selector.innerHTML='<div class="gate-ops" role="group" aria-label="Choose multiplication, division, or mixed facts">'+Object.values(G.OPERATIONS).map(op=>'<button type="button" data-operation="'+op.id+'" aria-pressed="'+(op.id===operation)+'">'+op.name+'</button>').join('')+'</div><label>Choose a Trail <select id="gate-mode">'+Object.entries(G.MODES).map(([k,m])=>'<option value="'+k+'">'+m.name+' · '+m.tables.join(', ')+'</option>').join('')+'</select></label>';
  placeSelector();selector.querySelector('select').value=mode;
  function syncOps(){selector.querySelectorAll('[data-operation]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.operation===operation)));}
  selector.querySelector('select').onchange=e=>{mode=e.target.value;localStorage.setItem('gate-mode',mode);};
  selector.querySelectorAll('[data-operation]').forEach(b=>b.onclick=()=>{operation=G.operationOf(b.dataset.operation);localStorage.setItem('gate-operation',operation);syncOps();});
  const layer=document.createElement('div');layer.id='gate-layer';layer.hidden=true;document.body.append(layer);
  function queueKey(){return operation==='mul'?mode:mode+':'+operation;}
  function placeSelector(){(document.querySelector('#trail-mode-home')||document.querySelector('header')).append(selector);}
  function pauseLabel(){const b=document.querySelector('#gate-pause');if(b)b.textContent=paused?'Resume':'Pause';juice.pause(isPaused());}
  function spawn(){
    if(CampOutpost.current().pendingBoss){boss.start(mode,operation);return;}
    fact=deck.next();chosenLane=null;const timing=G.readingWindow(pace,fact.story,streak,S.shieldTime>0);speed=timing.speed;
    S.targetSpeed=S.speed=speed;gateZ=S.z+speed*timing.readSeconds;S.gateSet={z:gateZ,values:fact.values};
    const wood=document.querySelector('#gate-wood');wood.classList.toggle('word-problem',!!fact.story);
    document.querySelector('#gate-equation').textContent=fact.story||fact.prompt;
    document.querySelector('#gate-tip').hidden=true;
    document.querySelector('#gate-multiplier').textContent=TrailSensory.multiplier(streak)+'x · '+streak+' streak';
    document.querySelector('#gate-counter').textContent=(count+1)+' / 18 gates';
    document.querySelectorAll('.gate-number').forEach((el,i)=>el.textContent=fact.values[i]);
    document.querySelectorAll('[data-lane] strong').forEach((el,i)=>el.textContent=fact.values[i]);
    document.querySelectorAll('[data-lane]').forEach((button,i)=>{
      button.setAttribute('aria-pressed','false');
      button.setAttribute('aria-label',['Left','Center','Right'][i]+': '+fact.values[i]);
    });
    document.querySelector('#gate-pace').textContent=(fact.story?'Word problem · take your time · ':pace.level?'Extra thinking time · ':'Choose your answer · ')+timing.readSeconds+' seconds';H.save();
  }
  function choose(i){
    if(!active||isPaused()||recover>0||boss.active||completed)return;
    if(chosenLane!==i)SoundFX.lane();chosenLane=i;S.lane=1-i;
    document.querySelectorAll('[data-lane]').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
  }
  function finish(){
    if(!active)return;active=false;closeRunDialog();boss.cancel();holds.clear();S.gateUpdate=null;S.onGateProjection=null;S.gateSet=null;S.shieldTime=0;
    S.setState('home');juice.stop();layer.hidden=true;H.save();H.exit();window.scrollTo({top:0,behavior:'auto'});document.querySelector('#start')?.focus();
  }
  function start(){
    if(active)return;
    H.enter();active=true;paused=completed=false;holds.clear();streak=count=score=recover=travel=0;protectedRecovery=false;
    S.setState('question');S.z=8;S.lane=S.x=S.shieldTime=0;S.stepJob=S.flyJob=S.adversityJob=null;lastZ=S.z;
    const p=H.profile();pace=new G.Pace(p.trail.gatePace);correctCount=bestStreak=skippedCount=0;S.gaitTime=0;p.trail.gateQueues=p.trail.gateQueues||{};
    const key=queueKey();
    deck=new G.Deck(mode,p.facts,Math.random,p.trail.gateQueues[key]||(p.trail.gateQueues[key]=[]),operation);
    selector.querySelector('select').disabled=true;selector.querySelectorAll('[data-operation]').forEach(b=>b.disabled=true);layer.hidden=false;
    layer.innerHTML='<div class="gate-top"><button id="gate-exit">Main Menu</button><button id="gate-outpost"><span class="shop-long">Outpost </span>⛺ · ✦ <b data-trail-wallet></b></button><span id="gate-counter"></span><button id="gate-mute" aria-label="Toggle sound">♪ Off</button><button id="gate-pause">Pause</button></div><div class="equation-wood" id="gate-wood"><small>'+G.MODES[mode].name+' · '+G.OPERATIONS[operation].name+'</small><strong id="gate-equation"></strong><span id="gate-multiplier">1x</span></div><div class="gate-read"><span id="gate-pace"></span><small>← → / A D / 1 2 3 · swipe or tap a number</small></div><div id="gate-tip" role="status" hidden></div>'+[0,1,2].map(i=>'<div class="gate-number" data-number="'+i+'"></div>').join('')+'<div class="gate-touch">'+['LEFT','CENTER','RIGHT'].map((n,i)=>'<button data-lane="'+i+'" aria-label="Choose '+n.toLowerCase()+' lane" aria-pressed="'+(i===1)+'">'+'<small>'+(i+1)+' · '+n+'</small><strong></strong></button>').join('')+'</div><div id="gate-score">0 points</div><span class="run-version">v2.3.0</span>';
    layer.querySelectorAll('[data-lane]').forEach(b=>b.onclick=()=>choose(+b.dataset.lane));
    juice.start(p);document.querySelector('#gate-exit').onclick=()=>showRunDialog('leave');document.querySelector('#gate-outpost').onclick=CampOutpost.open;
    document.querySelector('#gate-pause').onclick=()=>showRunDialog('pause');
    S.gateUpdate=dt=>{
      if(isPaused()){
        if(completed&&!holds.has('outpost')){S.clock+=dt;juice.update(dt,S.lane,streak);}
        return;
      }
      juice.update(dt,S.lane,streak);S.clock+=dt;
      if(boss.active){boss.update(dt);return;}
      S.shieldTime=Math.max(0,(S.shieldTime||0)-dt);
      const duration=Math.min(dt,recover>0?recover:Math.max(0,(gateZ-S.z)/speed));
      S.speed=speed*(recover>0&&!protectedRecovery?.4:1);S.z+=S.speed*duration;S.gaitTime+=duration*11*S.speed/10;
      travel+=S.z-lastZ;lastZ=S.z;S.x+=(S.lane*1.8-S.x)*(1-Math.exp(-12*dt));
      if(recover>0){
        recover-=duration;S.panicYaw=Math.sin(recover*16)*.08;
        if(recover<=.00001){recover=0;S.panicYaw=0;if(count>=18)complete();else spawn();}
        return;
      }
      if(S.z>=gateZ-.001)hit();
    };
    S.onGateProjection=(vp,path,hill)=>{
      const rect=S.canvas.getBoundingClientRect();
      document.querySelectorAll('.gate-number').forEach((el,i)=>{
        const x=path(gateZ)+(1-i)*1.8,y=hill(gateZ)+2,z=gateZ,w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];
        if(!S.gateSet||w<.2){el.hidden=true;return;}el.hidden=false;
        el.style.left=rect.left+((vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/w*.5+.5)*rect.width+'px';
        el.style.top=rect.top+(-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/w*.5+.5)*rect.height+'px';
        el.style.transform='translate(-50%,-50%) scale('+Math.max(.6,Math.min(1.5,14/w))+')';
      });
    };
    spawn();
  }
  function hit(){
    const res=deck.answer(chosenLane);if(!res)return;
    count++;const p=H.profile(),today=MeadowEngine.day();
    if(res.submitted){window.recordFamilyAnswer?.(res.subject,res.item,res.ok);
      const r=MeadowEngine.record(p,MeadowEngine.key(res.op==='div'?res.divisor:res.a,res.op==='div'?res.quotient:res.b));
      r.attempts++;r.lastDay=today;
      if(res.ok){
        r.correct++;
        if(r.lastAdvance!==today&&r.due<=today){r.stage=Math.min(5,r.stage+1);r.lastAdvance=today;r.due=today+MeadowEngine.INTERVALS[r.stage];}
      }else{r.stage=Math.max(0,r.stage-1);r.due=today;r.lapses++;}
      const d=p.daily[today]||(p.daily[today]={count:0,correct:0,bonus:false});d.count++;if(res.ok)d.correct++;
      if(d.count>=18&&!d.bonus){d.bonus=true;p.coins+=15;}
    }else skippedCount++;
    pace.record(res.ok);p.trail.gatePace=pace.snapshot();
    if(res.ok){
      streak++;correctCount++;bestStreak=Math.max(bestStreak,streak);const points=100*TrailSensory.multiplier(streak);score+=points;p.coins+=3;
      CampOutpost.correct(res.op==='div'?res.divisor:res.a,res.op==='div'?res.quotient:res.b,streak);
      juice.correct(gateZ,(1-chosenLane)*1.8,streak,points,CampOutpost.current().pendingBoss);
    }else{streak=0;if(res.submitted)juice.wrong();}
    document.querySelector('#gate-score').textContent=score+' points · '+Math.round(travel)+' m · '+count+' / 18 gates';H.save();
    if(!res.ok){
      recover=pace.settings().reviewSeconds;protectedRecovery=S.shieldTime>0;if(protectedRecovery)S.shieldTime=0;
      S.gateSet=null;document.querySelector('#gate-multiplier').textContent='1x · fresh start';
      const tip=document.querySelector('#gate-tip');tip.textContent=res.submitted?'🌿 Trail Tip: '+res.tip+'!'+(protectedRecovery?' Shield caught that vine!':''):'Gate passed before you chose. Tap a number at the next gate.';tip.hidden=false;
    }else if(CampOutpost.current().pendingBoss)boss.start(mode,operation);
    else if(count>=18)complete();else spawn();
  }
  function closeRunDialog(){if(runDialog){const d=runDialog;runDialog=null;d.close();d.remove();}holds.delete('menu');}
  function resume(){closeRunDialog();if(!active||completed)return;paused=false;S.resumeFrame=true;pauseLabel();}
  function showRunDialog(kind){
    if(!active||runDialog)return;paused=true;holds.add('menu');pauseLabel();
    const done=kind==='complete';
    const d=runDialog=document.createElement('dialog');d.className='trail-flow-dialog';d.setAttribute('aria-labelledby','trail-flow-title');
    d.innerHTML=done?
      '<span class="finish-medal" aria-hidden="true">🏁</span><p class="flow-eyebrow">ALL 18 GATES FINISHED</p><h2 id="trail-flow-title">You did it, trailblazer!</h2><div class="finish-stats"><span><b>'+correctCount+' / 18</b>correct answers</span><span><b>'+bestStreak+'</b>best streak</span><span><b>'+score+'</b>points</span></div><p>Your gold, gear and learning are saved.</p><p class="flow-note">'+(correctCount<18?'Missed facts will come back for practice. Take a break and try again later.':'Great remembering! A little practice again another day helps it stick.')+'</p><button id="trail-home" class="gold-button">Back to Main Menu</button><button id="trail-shop" class="outline-button">Visit the Outpost ⛺</button>':
      '<p class="flow-eyebrow">TAKE YOUR TIME</p><h2 id="trail-flow-title">'+(kind==='leave'?'Back to Main Menu?':'Trail paused')+'</h2><p>Your gold and learning are saved. '+(boss.active?'Your campfire will wait for you.':'Finish all 18 gates to complete this trail.')+'</p><button id="trail-continue" class="gold-button">Keep Running</button><button id="trail-home" class="outline-button">Back to Main Menu</button>';
    document.body.append(d);d.querySelector('#trail-home').onclick=finish;
    if(done)d.querySelector('#trail-shop').onclick=CampOutpost.open;else d.querySelector('#trail-continue').onclick=resume;
    d.addEventListener('cancel',e=>{e.preventDefault();if(done)finish();else resume();});
    d.showModal();d.querySelector(done?'#trail-home':'#trail-continue').focus();
  }
  function complete(){
    const p=H.profile(),today=MeadowEngine.day();
    if(!skippedCount){
      p.trail.visits[today]=true;p.trail.gateBests=p.trail.gateBests||{};
      const bestKey=operation==='mul'?mode:mode+':'+operation;
      p.trail.gateBests[bestKey]=Math.max(score,p.trail.gateBests[bestKey]||0);
      const days=Object.keys(p.trail.visits).map(Number).filter(d=>d<=today&&d>today-7);
      if(days.length>=3&&today-(p.trail.lastWeekAward??-100000)>=7){p.coins+=40;p.trail.lastWeekAward=today;}
    }
    S.gateSet=null;S.speed=0;completed=paused=true;juice.pause(true);
    document.querySelector('#gate-equation').textContent='Trail complete!';
    document.querySelector('#gate-wood')?.classList.remove('word-problem');
    document.querySelector('#gate-tip').hidden=true;
    document.querySelector('.gate-touch').hidden=true;showRunDialog('complete');
    document.querySelector('#gate-pause').hidden=true;H.save();
  }
  window.MathGates={start,finish,isPaused,placeSelector,get active(){return active;},get operation(){return operation;},hold(reason,value){if(value)holds.add(reason);else holds.delete(reason);if(active)pauseLabel();}};
  window.addEventListener('keydown',e=>{
    if(!active||e.repeat||(holds.has('outpost')||holds.has('menu'))||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    if(boss.active){if(/^[123]$/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();boss.answer(+e.key-1);}return;}
    let i;if(['ArrowLeft','a','A'].includes(e.key))i=Math.max(0,1-S.lane-1);
    if(['ArrowRight','d','D'].includes(e.key))i=Math.min(2,1-S.lane+1);
    if(/^[123]$/.test(e.key))i=+e.key-1;
    if(i!==undefined){e.preventDefault();e.stopImmediatePropagation();choose(i);}
  },true);
  let origin=null;
  layer.addEventListener('pointerdown',e=>{if(e.target.closest('button')||boss.active||isPaused())return;origin={x:e.clientX,y:e.clientY,id:e.pointerId,fact};layer.setPointerCapture(e.pointerId);});
  layer.addEventListener('pointerup',e=>{if(!origin||origin.id!==e.pointerId)return;const dx=e.clientX-origin.x,dy=e.clientY-origin.y,sameGate=origin.fact===fact;origin=null;if(sameGate&&Math.abs(dx)>=25&&Math.abs(dx)>Math.abs(dy)*1.2)choose(Math.max(0,Math.min(2,1-S.lane+(dx>0?1:-1))));});
  layer.addEventListener('pointercancel',()=>origin=null);
  document.addEventListener('visibilitychange',()=>{if(active&&document.hidden){paused=true;pauseLabel();H.save();}});
  const finishGate=finish;
  window.MathGates.finish=()=>{selector.querySelector('select').disabled=false;selector.querySelectorAll('[data-operation]').forEach(b=>b.disabled=false);finishGate();};
})();
