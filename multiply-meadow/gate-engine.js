(function(root){'use strict';
const MODES={warm:{name:'Warm-Up Trail',tables:[2,5,10]},ranger:{name:'Ranger Trail',tables:[3,4,6]},summit:{name:'Summit Trail',tables:[7,8,9,12]},master:{name:'Wildwood Master',tables:[2,3,4,5,6,7,8,9,10,11,12]}};
const OPERATIONS={mul:{id:'mul',name:'Multiplication',short:'× Times'},div:{id:'div',name:'Division',short:'÷ Share'},mixed:{id:'mixed',name:'Mixed',short:'Fact families'}};
const WEAK_FAMILIES=new Set(['2x9','2x6','3x7','4x6']);
const BONFIRE_WORD_PROBLEMS=2;
function familyKey(a,b){return [a,b].sort((x,y)=>x-y).join('x');}
function operationOf(value){return OPERATIONS[value]?value:'mul';}
function options(a,b,random=Math.random){const answer=a*b,candidates=[a*(b-1),a*(b+1),(a-1)*b,(a+1)*b,answer-a,answer+a,answer-2,answer+2,a+b],wrong=[...new Set(candidates)].filter(x=>x>0&&x!==answer);if(wrong.length<2)throw Error('Insufficient plausible distractors');const pick=wrong.map(v=>({v,r:random()})).sort((x,y)=>x.r-y.r).slice(0,2).map(x=>x.v);return [answer,...pick].map(v=>({v,r:random()})).sort((x,y)=>x.r-y.r).map(x=>x.v);}
function divisionOptions(dividend,divisor,random=Math.random){
  if(!Number.isInteger(divisor)||divisor===0)throw Error('Division needs a nonzero divisor');
  if(!Number.isInteger(dividend)||dividend%divisor!==0)throw Error('Fact gates use exact quotients');
  const quotient=dividend/divisor;
  const candidates=[quotient-1,quotient+1,quotient-2,quotient+2,divisor,dividend-divisor,quotient+divisor,Math.abs(divisor-quotient)||quotient+3,Math.floor(dividend/(divisor+1)),divisor>1?Math.floor(dividend/(divisor-1)):quotient+3,quotient+divisor-1,divisor+quotient];
  const wrong=[...new Set(candidates)].filter(x=>Number.isInteger(x)&&x>0&&x!==quotient);
  if(wrong.length<2)throw Error('Insufficient plausible distractors');
  const pick=wrong.map(v=>({v,r:random()})).sort((x,y)=>x.r-y.r).slice(0,2).map(x=>x.v);
  return [quotient,...pick].map(v=>({v,r:random()})).sort((x,y)=>x.r-y.r).map(x=>x.v);
}
function oneGroup(group){return group==='boxes'?'box':group==='shelves'?'shelf':group.replace(/s$/,'');}
function wordProblem(dividend,divisor,quotient,index,random=Math.random){
  const things=['apples','trail badges','water bottles','seed packets','picture books','smooth stones'];
  const groups=['baskets','friends','packs','boxes','shelves','piles'];
  const thing=things[Math.floor(random()*things.length)],group=groups[Math.floor(random()*groups.length)];
  const groupOne=oneGroup(group);
  const sharing=index%2===0;
  return sharing
    ? 'Share '+dividend+' '+thing+' equally among '+divisor+' '+group+'. How many in each '+groupOne+'?'
    : 'There are '+dividend+' '+thing+'. Each '+groupOne+' holds '+divisor+'. How many '+group+'?';
}
function mulWordProblem(a,b,index,random=Math.random){
  const things=['apples','trail badges','water bottles','seed packets','picture books','smooth stones'];
  const groups=['baskets','packs','boxes','shelves','piles','tables'];
  const thing=things[Math.floor(random()*things.length)],group=groups[Math.floor(random()*groups.length)];
  const groupOne=oneGroup(group);
  return index%2===0
    ? 'There are '+a+' '+group+' with '+b+' '+thing+' in each '+groupOne+'. How many '+thing+' in all?'
    : 'Each '+groupOne+' holds '+b+' '+thing+'. There are '+a+' '+group+'. How many '+thing+' in all?';
}
function campfireStory(op,a,b,index,random=Math.random){
  return op==='div'?wordProblem(a*b,a,b,index,random):mulWordProblem(a,b,index,random);
}
function nextCampfirePrompt({mode='warm',operation='mul',previous=null,wordCount=0,random=Math.random}={}){
  const tables=MODES[mode]?MODES[mode].tables:MODES.warm.tables;
  let a=tables[Math.floor(random()*tables.length)],b=2+Math.floor(random()*11);
  if(previous===a+'x'+b)b=b===12?2:b+1;
  const op=operation==='div'||(operation==='mixed'&&random()<.5)?'div':'mul';
  const story=(wordCount||0)<BONFIRE_WORD_PROBLEMS?campfireStory(op,a,b,wordCount||0,random):null;
  const fact=makeFact(op,a,b,random,story);
  return fact;
}
function inverseTip(divisor,quotient,dividend){return divisor+' × '+quotient+' = '+dividend+', so '+dividend+' ÷ '+divisor+' = '+quotient;}
function makeFact(op,a,b,random,story){
  if(op==='div'){
    const divisor=a,quotient=b,dividend=divisor*quotient;
    return {op:'div',a:divisor,b:quotient,divisor,quotient,dividend,correct:quotient,values:divisionOptions(dividend,divisor,random),prompt:story|| (dividend+' ÷ '+divisor+' = ?'),story:story||null,family:familyKey(divisor,quotient),item:dividend+' ÷ '+divisor,subject:'Division'};
  }
  return {op:'mul',a,b,correct:a*b,values:options(a,b,random),prompt:story||(a+' × '+b+' = ?'),story:story||null,family:familyKey(a,b),item:Math.min(a,b)+' × '+Math.max(a,b),subject:'Multiplication',dividend:a*b,divisor:a,quotient:b};
}
function queueItem(fact,operation){
  if(operation==='mixed'){
    if(fact.op==='div')return {op:'mul',a:fact.divisor,b:fact.quotient,delay:3};
    return {op:'div',a:fact.a,b:fact.b,delay:3,divisor:fact.a,quotient:fact.b,dividend:fact.a*fact.b};
  }
  if(fact.op==='div')return {op:'div',a:fact.divisor,b:fact.quotient,delay:3,divisor:fact.divisor,quotient:fact.quotient,dividend:fact.dividend};
  return {op:'mul',a:fact.b,b:fact.a,delay:3};
}
class Deck{
  constructor(mode='warm',facts={},random=Math.random,queue=[],operation='mul'){
    this.mode=MODES[mode]?mode:'warm';this.facts=facts||{};this.random=random;this.missedFactsQueue=Array.isArray(queue)?queue:[];this.history=[];this.index=0;this.operation=operationOf(operation);
  }
  pickOperation(){
    if(this.operation==='mixed')return this.random()<.5?'div':'mul';
    return this.operation==='div'?'div':'mul';
  }
  next(){
    this.index++;
    for(const item of this.missedFactsQueue)item.delay--;
    const i=this.missedFactsQueue.findIndex(x=>x.delay<=0);
    let f,retry=false;
    if(i>=0){f=this.missedFactsQueue[i];this.activeRetry=f;retry=true;}
    else{
      let pool=[];
      const today=root.MeadowEngine?.day()??Math.floor(Date.now()/86400000);
      for(const a of MODES[this.mode].tables)for(let b=2;b<=12;b++){
        const key=familyKey(a,b);
        if(this.history.slice(-3).includes(key))continue;
        const fact=this.facts[key]||{};
        let rank=(fact.stage||0)+((fact.due||0)>today?8:0)+this.random()*3;
        rank-=Math.min(0.45,(fact.lapses||0)*0.15);
        pool.push({a,b,key,rank});
      }
      pool.sort((a,b)=>a.rank-b.rank);
      const weak=pool.find(item=>WEAK_FAMILIES.has(item.key));
      f=weak&&this.random()<.18?weak:pool[0];
    }
    const op=retry?(f.op==='div'?'div':'mul'):this.pickOperation();
    const a=retry&&op==='div'?(f.divisor||f.a):f.a;
    const b=retry&&op==='div'?(f.quotient||f.b):f.b;
    this.current=makeFact(op,a,b,this.random,null);
    this.current.retry=retry;
    this.history.push(familyKey(a,b));
    return this.current;
  }
  answer(lane){
    const f=this.current;if(!f)return null;this.current=null;
    if(this.activeRetry){const i=this.missedFactsQueue.indexOf(this.activeRetry);if(i>=0)this.missedFactsQueue.splice(i,1);this.activeRetry=null;}
    const submitted=Number.isInteger(lane)&&lane>=0&&lane<f.values.length;
    const ok=submitted&&f.values[lane]===f.correct;
    if(!ok)this.missedFactsQueue.push(queueItem(f,this.operation));
    const tip=f.op==='div'?inverseTip(f.divisor,f.quotient,f.dividend):f.a+' × '+f.b+' = '+f.correct;
    return {...f,submitted,ok,tip};
  }
}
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
function readingWindow(pace,story,streak=0,shield=false){
  const timing=pace.settings(streak,shield);
  if(!story)return timing;
  const seconds=Math.max(timing.readSeconds,5);
  return {readSeconds:seconds,speed:timing.speed*timing.readSeconds/seconds,reviewSeconds:Math.max(timing.reviewSeconds,3)};
}
const api={MODES,OPERATIONS,WEAK_FAMILIES,BONFIRE_WORD_PROBLEMS,options,divisionOptions,wordProblem,mulWordProblem,campfireStory,nextCampfirePrompt,inverseTip,familyKey,operationOf,Deck,Pace,readingWindow,readSeconds:3.4,speed:streak=>Math.min(13,10+streak*.25)};
root.GateMath=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
