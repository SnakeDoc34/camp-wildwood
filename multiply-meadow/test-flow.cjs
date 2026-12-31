const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const G=require('./gate-engine.js'),E=require('./engine.js'),T=require('./trails-engine.js');
// Exercise the real gate controller with a minimal DOM; no rendering or time shortcuts.
function harness(){
  const ids=new Map(),all=[],listeners={};let focused,exited=0;
  class Element{
    constructor(tag='div'){this.tagName=tag.toUpperCase();this.hidden=false;this.disabled=false;this.style={};this.dataset={};this.children=[];this.classList={add(){},remove(){},toggle(){}};all.push(this);}
    set id(id){this._id=id;ids.set(id,this);} get id(){return this._id;}
    set innerHTML(html){this.html=html;this.children=[];for(const m of html.matchAll(/<([\w-]+)\b([^>]*)>/g)){const attrs=m[2],id=/\bid="([^"]+)"/.exec(attrs),lane=/data-lane="(\d)"/.exec(attrs),num=/class="gate-number"/.test(attrs);if(id||lane||num){const e=new Element(m[1]);if(id)e.id=id[1];if(lane){e.dataset.lane=lane[1];e.strong=new Element('strong');}if(num)e.isNumber=true;this.children.push(e);}}}
    querySelector(s){if(s==='select')return ids.get('gate-mode');return doc.querySelector(s);}
    querySelectorAll(s){return doc.querySelectorAll(s);}
    append(e){this.children.push(e);} setAttribute(k,v){this[k]=v;} addEventListener(k,fn){this['on'+k]=fn;}
    showModal(){this.open=true;} close(){this.open=false;this.onclose?.();} focus(){focused=this;} remove(){for(const e of this.children)if(e.id)ids.delete(e.id);}
  }
  const gateTouch=new Element(),header=new Element('header'),doc={hidden:false,body:new Element('body'),createElement:t=>new Element(t),addEventListener:(k,f)=>listeners[k]=f,
    querySelector:s=>s==='header'?header:s==='.gate-touch'?gateTouch:ids.get(s.slice(1)),querySelectorAll:s=>s==='.gate-number'?all.filter(e=>e.isNumber):s.startsWith('[data-lane]')?all.filter(e=>e.dataset.lane!==undefined).map(e=>s.endsWith('strong')?e.strong:e):[]};
  const start=new Element('button');start.id='start';const modeHost=new Element();modeHost.id='trail-mode-home';
  const p=T.upgrade(E.blank()),scene={z:8,x:0,lane:0,clock:0,canvas:{},setState(){this.speed=0;}},saved=[];
  const window={addEventListener:(k,f)=>listeners[k]=f,scrollTo(){}};
  class Juice{start(){}stop(){}pause(){}update(){}correct(){}wrong(){}}
  class Boss{constructor(_,__,done){this.done=done;this.active=false;}cancel(){this.active=false;}}
  const context={window,document:doc,localStorage:{getItem:()=>null,setItem(){}},GateMath:G,MeadowEngine:E,
    GateHost:{scene,profile:()=>p,save:()=>saved.push(JSON.parse(JSON.stringify(p))),enter(){},exit(){exited++;}},GateJuice:Juice,CampfireRound:Boss,
    CampOutpost:{current:()=>({pendingBoss:false}),correct(){},open(){window.MathGates.hold('outpost',true);}},SoundFX:{lane(){}},TrailSensory:{multiplier:n=>Math.min(10,1+Math.floor(n/3))}};
  vm.runInNewContext(fs.readFileSync(__dirname+'/gate-play.js','utf8'),context);
  const game=window.MathGates;game.start();
  function fact(){return ids.get('gate-equation').textContent.match(/\d+/g).map(Number);}
  function travel(){const gate=scene.gateSet;let elapsed=0;while(scene.gateSet===gate&&elapsed<12){scene.gateUpdate(.01);elapsed+=.01;}assert.ok(elapsed<12,'gate collision reached');while(!scene.gateSet&&!ids.has('trail-home')&&elapsed<20){scene.gateUpdate(.01);elapsed+=.01;}}
  function pass(ok){const eq=ids.get('gate-equation').textContent,f=fact(),answer=eq.includes('÷')?f[0]/f[1]:f[0]*f[1],i=scene.gateSet.values.findIndex(v=>ok?v===answer:v!==answer);doc.querySelectorAll('[data-lane]')[i].onclick();travel();return f;}
  return {game,scene,p,ids,doc,window,pass,travel,fact,get focused(){return focused;},get exited(){return exited;}};
}
assert.equal(new G.Pace(null).level,0);assert.equal(new G.Pace({level:999}).level,3);
const pace=new G.Pace();assert.equal(pace.settings().readSeconds,3.4);
pace.record(false);assert.equal(pace.settings().readSeconds,3.4);
pace.record(false);assert.equal(pace.settings().readSeconds,5);
pace.record(false);assert.equal(pace.settings().readSeconds,6.5);
pace.record(false);assert.equal(pace.settings().readSeconds,8);
for(let i=0;i<3;i++)pace.record(true);assert.equal(pace.level,3,'assistance does not disappear after one success');
pace.record(true);assert.equal(pace.level,2);
const resumed=new G.Pace(JSON.parse(JSON.stringify(pace.snapshot())));assert.equal(resumed.settings().readSeconds,6.5);
for(let level=0;level<4;level++)for(let streak=0;streak<40;streak++){const p=new G.Pace({level}),v=p.settings(streak,true);assert.ok(v.speed<=13);assert.ok(Math.abs(v.speed*v.readSeconds-Math.min(13,G.speed(streak)+.7)*3.4)<.00001,'longer window keeps spawn distance readable');}
const mixed=new G.Pace();[false,true,false,true,false].forEach(x=>mixed.record(x));assert.equal(mixed.level,1);
const h=harness();h.pass(false);h.pass(false);assert.equal(h.p.trail.gatePace.level,1);
assert.ok(Math.abs((h.scene.gateSet.z-h.scene.z)/h.scene.speed-5)<.001,'controller really grants five seconds');
h.ids.get('gate-pause').onclick();const stopped=h.scene.z;h.scene.gateUpdate(20);assert.equal(h.scene.z,stopped);assert.equal(h.focused.id,'trail-continue');
h.ids.get('trail-continue').onclick();assert.equal(h.game.isPaused(),false);
for(let i=0;i<4;i++)h.pass(true);assert.equal(h.p.trail.gatePace.level,0,'pace returns gradually after four correct');
h.ids.get('gate-exit').onclick();assert.equal(h.focused.id,'trail-continue');h.ids.get('trail-home').onclick();assert.equal(h.exited,1);
const full=harness();for(let i=0;i<18;i++)full.pass(true);
assert.equal(full.focused.id,'trail-home','completed trail focuses obvious main menu action');
assert.equal(full.scene.speed,0);const endZ=full.scene.z;full.scene.gateUpdate(20);assert.equal(full.scene.z,endZ);
assert.equal(full.p.coins,69,'completion rewards exactly once');assert.ok(full.p.trail.gateBests.warm>0);
full.ids.get('trail-home').onclick();assert.equal(full.exited,1);assert.equal(full.game.active,false);assert.equal(full.scene.gateUpdate,null);
function putCorrectIn(h, lane) {
  const [a,b]=h.fact(),values=h.scene.gateSet.values;
  const i=values.indexOf(a*b);
  [values[i],values[lane]]=[values[lane],values[i]];
}
const idle=harness();
for(let i=0;i<18;i++){putCorrectIn(idle,1);idle.travel();}
assert.equal(idle.p.coins,0,'idle runner earns no gold even if every occupied lane is correct');
assert.deepEqual(idle.p.facts,{});
assert.deepEqual(idle.p.daily,{});
assert.deepEqual(idle.p.trail.visits,{});
assert.equal(idle.p.trail.gateBests,undefined);
const center=harness();
for(let i=0;i<2;i++){
  putCorrectIn(center,1);
  center.doc.querySelectorAll('[data-lane]')[1].onclick();
  center.travel();
  assert.equal(center.doc.querySelectorAll('[data-lane]')[1]['aria-pressed'],'false','each gate clears the answer');
}
assert.equal(center.p.coins,6,'an explicit repeat selection is credited');
putCorrectIn(center,1);
center.travel();
assert.equal(center.p.coins,6,'prior selections cannot answer a new gate');
// A due retry survives closing/reloading while its gate is still approaching.
let queue=[],deck=new G.Deck('warm',{},Math.random,queue),f=deck.next();deck.answer(f.values.findIndex(v=>v!==f.a*f.b));
for(let i=0;i<2;i++){const q=deck.next();deck.answer(q.values.indexOf(q.a*q.b));}
const due=deck.next();assert.equal(due.a,f.b);assert.equal(queue.length,1,'active unanswered retry stays saved');
queue=JSON.parse(JSON.stringify(queue));deck=new G.Deck('warm',{},Math.random,queue);const again=deck.next();assert.equal(again.a,f.b);assert.equal(again.b,f.a);deck.answer(again.values.indexOf(again.a*again.b));assert.equal(queue.length,0);
console.log('Adaptive pace, navigation, single rewards, explicit gate answers and interrupted retry persistence passed');
