const assert=require('node:assert/strict'),G=require('./gate-engine.js'),E=require('./engine.js'),T=require('./trails-engine.js'),R=require('./outpost-engine.js');
let checks=0;
function check(name,fn){fn();checks++;console.log('PASS '+name);}

check('division options never divide by zero, never use remainders, and keep one correct quotient',()=>{
  for(let divisor=2;divisor<=12;divisor++)for(let quotient=2;quotient<=12;quotient++){
    const dividend=divisor*quotient;
    for(let n=0;n<25;n++){
      const values=G.divisionOptions(dividend,divisor);
      assert.equal(values.length,3);
      assert.equal(new Set(values).size,3);
      assert.equal(values.filter(v=>v===quotient).length,1);
      assert.ok(values.every(v=>Number.isInteger(v)&&v>0&&v!==dividend/0));
      assert.equal(dividend%divisor,0);
    }
  }
  assert.throws(()=>G.divisionOptions(18,0));
  assert.throws(()=>G.divisionOptions(18,5));
});

check('division deck shows exact facts, records family partners, and retries after three gates',()=>{
  const queue=[],deck=new G.Deck('ranger',{},()=>0.2,queue,'div');
  const seen=[];
  for(let i=0;i<8;i++){
    const fact=deck.next();
    assert.equal(fact.op,'div');
    assert.equal(fact.dividend,fact.divisor*fact.quotient);
    assert.equal(fact.correct,fact.quotient);
    assert.equal(fact.subject,'Division');
    assert.equal(fact.item,fact.dividend+' ÷ '+fact.divisor);
    assert.ok(fact.divisor>=2&&fact.divisor<=12);
    assert.equal(fact.values.filter(v=>v===fact.correct).length,1);
    seen.push(fact);
    if(i===0)deck.answer(fact.values.findIndex(v=>v!==fact.correct));
    else deck.answer(fact.values.indexOf(fact.correct));
  }
  assert.equal(seen[3].dividend,seen[0].dividend);
  assert.equal(seen[3].divisor,seen[0].divisor);
  assert.equal(queue.length,0);
});

check('a missed division fact is linked to multiplication only after the attempt',()=>{
  const deck=new G.Deck('warm',{},Math.random,[],'div');
  const fact=deck.next();
  const miss=deck.answer(fact.values.findIndex(v=>v!==fact.correct));
  assert.equal(miss.ok,false);
  assert.equal(miss.tip,fact.divisor+' × '+fact.quotient+' = '+fact.dividend+', so '+fact.dividend+' ÷ '+fact.divisor+' = '+fact.quotient);
  const next=deck.next();
  assert.notEqual(next.prompt.includes(String(fact.correct)+'!'),true);
});

check('mixed mode retries the partner operation and keeps one family key',()=>{
  const deck=new G.Deck('master',{},()=>0.1,[],'mixed');
  const first=deck.next();
  deck.answer(first.values.findIndex(v=>v!==first.correct));
  for(let i=0;i<2;i++){const q=deck.next();deck.answer(q.values.indexOf(q.correct));}
  const retry=deck.next();
  assert.equal(retry.retry,true);
  assert.notEqual(retry.op,first.op);
  assert.equal(retry.family,first.family);
});

check('running division gates never use word problems and keep plain exact facts',()=>{
  const deck=new G.Deck('warm',{},()=>0.3,[],'div');
  for(let i=0;i<18;i++){
    const fact=deck.next();
    assert.equal(fact.story,null);
    assert.equal(fact.prompt,fact.dividend+' ÷ '+fact.divisor+' = ?');
    assert.equal(fact.dividend%fact.divisor,0);
    deck.answer(fact.values.indexOf(fact.correct));
  }
});

check('division word problems stay exact and never reveal the quotient in the story',()=>{
  for(let i=0;i<2;i++){
    const story=G.wordProblem(12,3,4,i,()=>0.3);
    assert.match(story,/How many/);
    assert.ok(!story.includes('= 4'));
    assert.ok(story.length<110);
    assert.ok(!story.includes('12 ÷ 3 = 4'));
  }
  const fact=G.nextCampfirePrompt({mode:'warm',operation:'div',wordCount:0,random:()=>0.3});
  assert.equal(fact.op,'div');
  assert.ok(fact.story);
  assert.equal(fact.prompt,fact.story);
  assert.equal(fact.subject,'Division');
  assert.equal(fact.item,fact.dividend+' ÷ '+fact.divisor);
  assert.ok(!fact.story.includes('= '+fact.correct));
});

check('known weak families and their division partners are weighted without crowding out other facts',()=>{
  const counts={weak:0,other:0};
  for(let n=0;n<400;n++){
    const deck=new G.Deck('master',{},Math.random,[],'div');
    const fact=deck.next();
    if(G.WEAK_FAMILIES.has(fact.family))counts.weak++;else counts.other++;
  }
  assert.ok(counts.weak>50,'weak families should appear more often than an unweighted first gate');
  assert.ok(counts.other>220,'practice should still mix in other facts');
});

check('old multiplication queues and saves still load as multiplication retries',()=>{
  const queue=[{a:5,b:2,delay:1}];
  const deck=new G.Deck('warm',{},Math.random,queue);
  const fact=deck.next();
  assert.equal(fact.op,'mul');
  assert.equal(fact.a,5);assert.equal(fact.b,2);
  const profile=T.upgrade(E.blank());
  assert.equal(profile.facts['2x9'],undefined);
  const save=R.load({players:[{goldBalance:12,factMastery:{'2x9':3}}]},[profile],0);
  assert.equal(save.players[0].factMastery['2x9'],3);
});

check('campfire division prompts survive reload and still reject broken values',()=>{
  const state=R.normalize({pendingBoss:true,campfire:{remaining:8,logs:1,prompt:{op:'div',a:6,b:4,values:[3,4,5]}}});
  assert.equal(state.campfire.prompt.op,'div');
  assert.equal(state.campfire.prompt.correct,4);
  const answered=R.bossAnswer(state,1);
  assert.equal(answered.ok,true);
  assert.match(answered.tip,/6 × 4 = 24, so 24 ÷ 6 = 4/);
  const legacy=R.normalize({pendingBoss:true,campfire:{remaining:8,logs:0,prompt:{a:2,b:5,values:[10,12,7]}}});
  assert.equal(legacy.campfire.prompt.a,2);
  assert.equal(R.bossAnswer(legacy,0).ok,true);
});

check('word-problem pace grants at least five seconds without changing saved assistance rules',()=>{
  const pace=new G.Pace();
  const plain=G.readingWindow(pace,null);
  const story=G.readingWindow(pace,'Share 12 apples equally among 3 baskets. How many in each basket?');
  assert.equal(plain.readSeconds,3.4);
  assert.equal(story.readSeconds,5);
  assert.ok(Math.abs(story.speed*story.readSeconds-plain.speed*plain.readSeconds)<1e-9);
});

console.log(checks+' division engine checks passed');
