const assert=require('node:assert/strict'),G=require('./gate-engine.js');let checks=0;
for(let a=2;a<=12;a++)for(let b=2;b<=12;b++)for(let n=0;n<20;n++){const v=G.options(a,b);assert.equal(new Set(v).size,3);assert.ok(v.every(x=>x>0));assert.ok(v.includes(a*b));const legal=[a*(b-1),a*(b+1),(a-1)*b,(a+1)*b,a*b-a,a*b+a,a*b-2,a*b+2,a+b];assert.ok(v.filter(x=>x!==a*b).every(x=>legal.includes(x)));checks++;}
for(let mode of Object.keys(G.MODES)){const d=new G.Deck(mode);let originals=[];for(let i=0;i<15;i++){const f=d.next();if(i<3)originals.push(f);if(i>=3&&i<6){assert.equal(f.a,originals[i-3].b);assert.equal(f.b,originals[i-3].a);}d.answer(i<3?f.values.findIndex(x=>x!==f.a*f.b):f.values.indexOf(f.a*f.b));}assert.equal(d.missedFactsQueue.length,0);}
assert.equal(G.speed(100),13);assert.equal(G.speed(0),10);assert.equal(G.readSeconds,3.4);
for(let a=2;a<=12;a++)for(let b=2;b<=12;b++)for(let n=0;n<12;n++){const dividend=a*b,v=G.divisionOptions(dividend,a);assert.equal(new Set(v).size,3);assert.ok(v.every(x=>Number.isInteger(x)&&x>0));assert.equal(v.filter(x=>x===b).length,1);checks++;}
assert.throws(()=>G.divisionOptions(24,0),/nonzero divisor/);
assert.throws(()=>G.divisionOptions(25,6),/exact quotients/);
console.log(checks+' distractor samples plus simultaneous N+3 retries in all modes and speed limits passed');
