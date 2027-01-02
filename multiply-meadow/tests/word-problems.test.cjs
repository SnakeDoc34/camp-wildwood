const assert=require('node:assert/strict');
const G=require('../gate-engine.js');
const R=require('../outpost-engine.js');

let checks=0;
function check(name,fn){fn();checks++;console.log('PASS '+name);}

function runGates(operation){
  const deck=new G.Deck('ranger',{},Math.random,[],'mul'===operation?'mul':operation);
  const facts=[];
  for(let i=0;i<18;i++){
    const fact=deck.next();
    facts.push(fact);
    deck.answer(fact.values.indexOf(fact.correct));
  }
  return facts;
}

function playBonfire(operation,answerCorrect=true){
  const state=R.normalize({pendingBoss:true});
  const round=R.startBoss(state);
  const prompts=[];
  let previous=null,guard=0;
  while(round.remaining>0&&round.logs<5&&guard++<40){
    if(round.cooldown>0){R.tickBoss(state,Math.min(1,round.cooldown));continue;}
    if(!round.prompt){
      const fact=G.nextCampfirePrompt({mode:'ranger',operation,previous,wordCount:round.wordCount||0});
      previous=fact.a+'x'+fact.b;
      round.prompt=fact;
    }
    prompts.push({...round.prompt,remaining:round.remaining,wordCount:round.wordCount||0});
    const correct=round.prompt.values.indexOf(round.prompt.correct);
    const lane=answerCorrect?correct:(correct+1)%3;
    R.bossAnswer(state,lane);
  }
  return {state,round,prompts};
}

check('running gates never show word problems in multiplication, division, or mixed trails',()=>{
  for(const operation of ['mul','div','mixed']){
    const facts=runGates(operation);
    assert.equal(facts.length,18);
    for(const fact of facts){
      assert.equal(fact.story,null);
      assert.doesNotMatch(fact.prompt,/How many|Share |There are /);
      if(fact.op==='div')assert.equal(fact.prompt,fact.dividend+' ÷ '+fact.divisor+' = ?');
      else assert.equal(fact.prompt,fact.a+' × '+fact.b+' = ?');
    }
  }
});

check('each bonfire period asks exactly two word problems, then plain facts',()=>{
  for(const operation of ['mul','div','mixed']){
    const {prompts}=playBonfire(operation,true);
    const stories=prompts.filter(p=>p.story);
    assert.equal(stories.length,2,operation+' bonfire should include exactly two word problems');
    assert.ok(prompts[0].story);
    assert.ok(prompts[1].story);
    assert.ok(prompts.slice(2).every(p=>!p.story));
    for(const story of stories){
      assert.match(story.story,/How many/);
      assert.ok(story.story.length<=160);
      assert.ok(!story.story.includes('= '+story.correct));
      assert.equal(story.subject,story.op==='div'?'Division':'Multiplication');
      assert.equal(story.item,story.op==='div'?story.dividend+' ÷ '+story.a:Math.min(story.a,story.b)+' × '+Math.max(story.a,story.b));
    }
  }
});

check('missed bonfire word problems still count toward the two-story limit',()=>{
  const {prompts}=playBonfire('div',false);
  assert.equal(prompts.filter(p=>p.story).length,2);
  assert.ok(prompts.slice(0,2).every(p=>p.story));
});

check('bonfire word problems hold the 12-second clock so there is time to read',()=>{
  const state=R.normalize({pendingBoss:true});
  const round=R.startBoss(state);
  round.prompt=G.nextCampfirePrompt({mode:'warm',operation:'div',wordCount:0,random:()=>0.2});
  assert.ok(round.prompt.story);
  for(let i=0;i<50;i++)assert.equal(R.tickBoss(state,.1),false);
  assert.equal(round.remaining,12);
  const answered=R.bossAnswer(state,round.prompt.values.indexOf(round.prompt.correct));
  assert.equal(answered.ok,true);
  assert.equal(round.wordCount,1);
  R.tickBoss(state,.5);
  const afterCooldown=round.remaining;
  round.prompt=G.nextCampfirePrompt({mode:'warm',operation:'div',wordCount:round.wordCount,random:()=>0.4});
  assert.ok(round.prompt.story);
  R.tickBoss(state,1);
  assert.equal(round.remaining,afterCooldown);
  R.bossAnswer(state,round.prompt.values.indexOf(round.prompt.correct));
  assert.equal(round.wordCount,2);
  R.tickBoss(state,.5);
  round.prompt=G.nextCampfirePrompt({mode:'warm',operation:'div',wordCount:round.wordCount,random:()=>0.6});
  assert.equal(round.prompt.story,null);
  const before=round.remaining;
  R.tickBoss(state,1);
  assert.ok(round.remaining<before);
});

check('saved bonfire word problems reload with the story and keep old saves compatible',()=>{
  const live=R.normalize({pendingBoss:true,campfire:{remaining:9,logs:1,wordCount:1,prompt:{op:'div',a:6,b:4,values:[3,4,5],story:'Share 24 apples equally among 6 baskets. How many in each basket?',subject:'Division',item:'24 ÷ 6'}}});
  assert.equal(live.campfire.wordCount,1);
  assert.equal(live.campfire.prompt.story,'Share 24 apples equally among 6 baskets. How many in each basket?');
  assert.equal(live.campfire.prompt.item,'24 ÷ 6');
  R.tickBoss(live,2);
  assert.equal(live.campfire.remaining,9,'reading a restored word problem does not burn the clock');
  const legacy=R.normalize({pendingBoss:true,campfire:{remaining:8,logs:0,prompt:{a:2,b:5,values:[10,12,7]}}});
  assert.equal(legacy.campfire.wordCount,0);
  assert.equal(legacy.campfire.prompt.story,undefined);
  assert.equal(R.bossAnswer(legacy,0).ok,true);
});

check('word-problem generators never put the answer in the story',()=>{
  for(let a=2;a<=12;a++)for(let b=2;b<=12;b++){
    const div=G.wordProblem(a*b,a,b,a%2,()=>0.5);
    const mul=G.mulWordProblem(a,b,b%2,()=>0.5);
    assert.ok(!div.includes('= '+b));
    assert.ok(!mul.includes('= '+(a*b)));
    assert.ok(div.length<110);
    assert.ok(mul.length<120);
  }
});

console.log(checks+' word-problem routing checks passed');
