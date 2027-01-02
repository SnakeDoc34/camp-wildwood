/* Persistent economy and campfire rules. No rendering, storage or DOM dependency. */
(function(root){
  'use strict';
  const KEY='wildwood_multiply_save_v2';
  const ITEMS=[
    {id:'stetson',slot:'hat',name:'Ranger Stetson',cost:150,icon:'hat',color:'#b68b55',detail:'A wide brim for bold trails.'},
    {id:'bear-beanie',slot:'hat',name:'Cozy Bear Beanie',cost:300,icon:'bear',color:'#ba8c65',detail:'Two little ears. Big explorer energy.'},
    {id:'headlamp',slot:'hat',name:'Explorer Headlamp',cost:500,icon:'lamp',color:'#78dce9',detail:'Lights the ground ahead at night.'},
    {id:'golden-crown',slot:'hat',name:'Golden Crown',cost:1000,icon:'crown',color:'#ffd76b',detail:'Royalty of the running trail.'},
    {id:'pinecone-dust',slot:'trailEffect',name:'Pinecone Dust',cost:0,icon:'pine',color:'#d0a16c',detail:'A little forest follows every step.'},
    {id:'golden-sparks',slot:'trailEffect',name:'Golden Sparks',cost:250,icon:'spark',color:'#ffda65',detail:'Leave a trail of tiny golden stars.'},
    {id:'rainbow-fireflies',slot:'trailEffect',name:'Rainbow Fireflies',cost:600,icon:'firefly',color:'#c4a6ff',detail:'A parade of colorful little lights.'},
    {id:'lightning-stride',slot:'trailEffect',name:'Lightning Stride',cost:900,icon:'bolt',color:'#80e5ff',detail:'Electric blue flashes at your heels.'},
    {id:'river-otter',slot:'companion',name:'River Otter',cost:400,icon:'otter',color:'#c2a07b',detail:'A bouncing, whiskered trail buddy.'},
    {id:'camp-badger',slot:'companion',name:'Camp Badger',cost:700,icon:'badger',color:'#b6c5d2',detail:'A brave striped friend for every fork.'},
    {id:'golden-eagle',slot:'companion',name:'Golden Eagle',cost:1200,icon:'eagle',color:'#e8bf65',detail:'Your very own soaring wingmate.'}
  ];
  const BADGES=[
    {id:'first-spark',name:'First Spark',goal:'5 correct gates in a row',icon:'spark',color:'#ffbf67'},
    {id:'blazing-trail',name:'Blazing Trail',goal:'15 correct gates in a row',icon:'bolt',color:'#8edff3'},
    {id:'gold-prospector',name:'Gold Prospector',goal:'Earn 1,000 gold over time',icon:'crown',color:'#ffdf78'},
    {id:'table-tamer',name:'Table Tamer',goal:'25 correct facts involving 6, 7, 8 or 9',icon:'pine',color:'#8fe0b3'},
    {id:'night-owl',name:'Night Owl',goal:'Reach Starlight Glade',icon:'owl',color:'#b6acff'}
  ];
  const integer=(n,max=100000000)=>Math.max(0,Math.min(max,Number.isSafeInteger(n)?n:0));
  const key=(a,b)=>[a,b].sort((x,y)=>x-y).join('x');
  function normalize(raw={},legacy={}){
    if(!raw||typeof raw!=='object')raw={};
    const balance=integer(raw.goldBalance??raw.totalGold??legacy.coins);
    const facts={};
    const source=raw.factMastery||Object.fromEntries(Object.entries(legacy.facts||{}).map(([k,f])=>[k,f.correct]));
    for(const [k,n] of Object.entries(source))if(/^\d{1,2}x\d{1,2}$/.test(k)&&k.split('x').every(x=>+x>=0&&+x<=12))facts[k]=integer(n);
    const owned=[...new Set(['pinecone-dust',...(Array.isArray(raw.unlockedItems)?raw.unlockedItems:[])])].filter(id=>ITEMS.some(i=>i.id===id));
    const gear={hat:null,trailEffect:'pinecone-dust',companion:null};
    for(const slot of Object.keys(gear))if(ITEMS.some(i=>i.id===raw.equippedGear?.[slot]&&i.slot===slot)&&owned.includes(raw.equippedGear[slot]))gear[slot]=raw.equippedGear[slot];
    const totalCorrect=integer(raw.correctGates??legacy.trail?.gateCorrectTotal);
    const s={totalGold:Math.max(balance,integer(raw.totalGold??balance)),goldBalance:balance,
      highStreak:integer(raw.highStreak??legacy.trail?.lastRun?.maxStreak),unlockedItems:owned,equippedGear:gear,
      badges:[...new Set(Array.isArray(raw.badges)?raw.badges:[])].filter(id=>BADGES.some(b=>b.id===id)),
      factMastery:facts,correctGates:totalCorrect,reachedNight:!!raw.reachedNight||(!raw.pendingBoss&&totalCorrect>=20),
      nextBossAt:Math.max((Math.floor(totalCorrect/10)+1)*10,integer(raw.nextBossAt)),pendingBoss:!!raw.pendingBoss,
      campfire:null};
    const b=raw.campfire;
    if(b&&typeof b==='object'&&s.pendingBoss){
      s.campfire={remaining:Math.max(0,Math.min(12,Number(b.remaining)||0)),logs:integer(b.logs,5),sequence:integer(b.sequence),cooldown:0,prompt:null,wordCount:integer(b.wordCount,2)};
      if(b.prompt&&[b.prompt.a,b.prompt.b].every(n=>Number.isInteger(n)&&n>=2&&n<=12)&&Array.isArray(b.prompt.values)&&b.prompt.values.length===3&&new Set(b.prompt.values).size===3&&b.prompt.values.every(n=>Number.isInteger(n)&&n>0)){
        const op=b.prompt.op==='div'?'div':'mul',correct=op==='div'?b.prompt.b:b.prompt.a*b.prompt.b;
        if(b.prompt.values.includes(correct)){
          const prompt={a:b.prompt.a,b:b.prompt.b,values:[...b.prompt.values],op,correct,dividend:b.prompt.a*b.prompt.b};
          if(typeof b.prompt.story==='string'&&b.prompt.story.length>0&&b.prompt.story.length<=160)prompt.story=b.prompt.story;
          if(typeof b.prompt.subject==='string'&&b.prompt.subject.length>0&&b.prompt.subject.length<=48)prompt.subject=b.prompt.subject;
          if(typeof b.prompt.item==='string'&&b.prompt.item.length>0&&b.prompt.item.length<=160)prompt.item=b.prompt.item;
          s.campfire.prompt=prompt;
        }
      }
    }
    return s;
  }
  function load(raw,profiles,active=0){
    if(!raw||typeof raw!=='object')raw={};
    return {version:'2.2.0',activeProfile:active,players:profiles.map((p,i)=>normalize(raw.players?.[i]||(i===(raw.activeProfile??0)?raw:{}),p))};
  }
  function snapshot(save){return {...save.players[save.activeProfile],version:'2.2.0',activeProfile:save.activeProfile,players:save.players};}
  function buy(s,id){const item=ITEMS.find(i=>i.id===id);if(!item)return false;if(s.unlockedItems.includes(id))return true;if(s.goldBalance<item.cost)return false;s.goldBalance-=item.cost;s.unlockedItems.push(id);return true;}
  function equip(s,slot,id){if(id===null&&['hat','companion'].includes(slot)){s.equippedGear[slot]=null;return true;}if(!ITEMS.some(i=>i.id===id&&i.slot===slot)||!s.unlockedItems.includes(id))return false;s.equippedGear[slot]=id;return true;}
  function wallet(s,balance){balance=integer(balance);s.totalGold+=Math.max(0,balance-s.goldBalance);s.goldBalance=balance;}
  function recall(s,a,b,streak,isGate=true){
    const k=key(a,b);s.factMastery[k]=integer((s.factMastery[k]||0)+1);
    if(isGate){s.correctGates++;s.highStreak=Math.max(s.highStreak,streak);if(s.correctGates>=s.nextBossAt){s.pendingBoss=true;s.nextBossAt=(Math.floor(s.correctGates/10)+1)*10;}}
  }
  function badgeProgress(s,id){
    if(id==='first-spark')return [Math.min(s.highStreak,5),5];
    if(id==='blazing-trail')return [Math.min(s.highStreak,15),15];
    if(id==='gold-prospector')return [Math.min(s.totalGold,1000),1000];
    if(id==='night-owl')return [s.reachedNight?1:0,1];
    const count=Object.entries(s.factMastery).filter(([k])=>k.split('x').some(n=>[6,7,8,9].includes(+n))).reduce((n,[,v])=>n+v,0);
    return [Math.min(count,25),25];
  }
  function badges(s){const unlocked=[];for(const b of BADGES){const [n,goal]=badgeProgress(s,b.id);if(n>=goal&&!s.badges.includes(b.id)){s.badges.push(b.id);unlocked.push(b.id);}}return unlocked;}
  function startBoss(s){if(!s.pendingBoss)return null;return s.campfire||(s.campfire={remaining:12,logs:0,sequence:0,cooldown:0,prompt:null,wordCount:0});}
  function bossAnswer(s,index){const b=s.campfire;if(!b||!b.prompt||b.remaining<=0||b.logs>=5||b.cooldown>0)return null;const p=b.prompt;b.prompt=null;b.sequence++;if(p.story)b.wordCount=Math.min(2,(b.wordCount||0)+1);const ok=p.values[index]===(p.correct??p.a*p.b);if(ok){b.logs++;recall(s,p.a,p.b,0,false);}b.cooldown=ok?.4:.85;return {...p,ok,gold:ok?50:0,tip:p.op==='div'?(p.a+' × '+p.b+' = '+(p.a*p.b)+', so '+(p.a*p.b)+' ÷ '+p.a+' = '+p.b):(p.a+' × '+p.b+' = '+p.a*p.b)};}
  function tickBoss(s,dt){const b=s.campfire;if(!b)return true;dt=Math.max(0,Math.min(1,dt));if(!(b.prompt&&b.prompt.story))b.remaining=Math.max(0,b.remaining-dt);b.cooldown=Math.max(0,b.cooldown-dt);return b.remaining<=0||b.logs>=5;}
  function finishBoss(s){s.pendingBoss=false;s.campfire=null;}
  const api={KEY,ITEMS,BADGES,normalize,load,snapshot,buy,equip,wallet,recall,badges,badgeProgress,startBoss,bossAnswer,tickBoss,finishBoss,key};
  root.OutpostRules=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
