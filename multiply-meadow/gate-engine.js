(function(root){'use strict';
const MODES={warm:{name:'Warm-Up Trail',tables:[2,5,10]},ranger:{name:'Ranger Trail',tables:[3,4,6]},summit:{name:'Summit Trail',tables:[7,8,9,12]},master:{name:'Wildwood Master',tables:[2,3,4,5,6,7,8,9,10,11,12]}};
function options(a,b,random=Math.random){const answer=a*b,candidates=[a*(b-1),a*(b+1),(a-1)*b,(a+1)*b,answer-a,answer+a,answer-2,answer+2,a+b],wrong=[...new Set(candidates)].filter(x=>x>0&&x!==answer);if(wrong.length<2)throw Error('Insufficient plausible distractors');const pick=wrong.map(v=>({v,r:random()})).sort((x,y)=>x.r-y.r).slice(0,2).map(x=>x.v);return [answer,...pick].map(v=>({v,r:random()})).sort((x,y)=>x.r-y.r).map(x=>x.v);}
class Deck{constructor(mode='warm',facts={},random=Math.random,queue=[]){this.mode=mode;this.facts=facts;this.random=random;this.missedFactsQueue=queue;this.history=[];this.index=0;}
next(){this.index++;for(const item of this.missedFactsQueue)item.delay--;const i=this.missedFactsQueue.findIndex(x=>x.delay<=0);let f;if(i>=0){f=this.missedFactsQueue[i];this.activeRetry=f;}else{let pool=[];for(const a of MODES[this.mode].tables)for(let b=2;b<=12;b++){const key=[a,b].sort((x,y)=>x-y).join('x');if(this.history.slice(-3).includes(key))continue;pool.push({a,b,key,rank:(this.facts[key]?.stage||0)+((this.facts[key]?.due||0)>(root.MeadowEngine?.day()??Math.floor(Date.now()/86400000))?8:0)+this.random()*3});}pool.sort((a,b)=>a.rank-b.rank);f=pool[0];}this.current={a:f.a,b:f.b,values:options(f.a,f.b,this.random)};this.history.push([f.a,f.b].sort((a,b)=>a-b).join('x'));return this.current;}
answer(lane){
  const f=this.current;if(!f)return null;this.current=null;
  if(this.activeRetry){const i=this.missedFactsQueue.indexOf(this.activeRetry);if(i>=0)this.missedFactsQueue.splice(i,1);this.activeRetry=null;}
  const submitted=Number.isInteger(lane)&&lane>=0&&lane<f.values.length;
  const ok=submitted&&f.values[lane]===f.a*f.b;
  if(!ok)this.missedFactsQueue.push({a:f.b,b:f.a,delay:3});
  return {...f,submitted,ok,correct:f.a*f.b};
}}
// Extra thinking time changes the actual travel window, not just animation speed.
class Pace{
 constructor(saved={}){if(!saved||typeof saved!=='object')saved={};this.level=Number.isInteger(saved.level)?Math.max(0,Math.min(3,saved.level)):0;this.clean=Number.isInteger(saved.clean)?Math.max(0,Math.min(3,saved.clean)):0;this.recent=Array.isArray(saved.recent)?saved.recent.filter(x=>typeof x==='boolean').slice(-5):[];}
 record(ok){
  this.recent.push(!!ok);this.recent=this.recent.slice(-5);
  if(ok){if(++this.clean>=4){this.level=Math.max(0,this.level-1);this.clean=0;this.recent=[];}}
  else{this.clean=0;const n=this.recent.length;if((n>=2&&!this.recent[n-2])||this.recent.filter(x=>!x).length>=3)this.level=Math.min(3,this.level+1);}
 }
 settings(streak=0,shield=false){const seconds=[3.4,5,6.5,8][this.level],base=Math.min(13,10+Math.max(0,streak)*.25+(shield?.7:0));return {readSeconds:seconds,speed:base*3.4/seconds,reviewSeconds:[2,3,3.5,4][this.level]};}
 snapshot(){return {level:this.level,clean:this.clean,recent:[...this.recent]};}
}
const api={MODES,options,Deck,Pace,readSeconds:3.4,speed:streak=>Math.min(13,10+streak*.25)};root.GateMath=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);

