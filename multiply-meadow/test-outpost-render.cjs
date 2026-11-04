const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),R=require('./outpost-engine.js');
const scope={window:{},document:{hidden:false},matchMedia:()=>({matches:false}),requestAnimationFrame:()=>0};
vm.runInNewContext(fs.readFileSync(__dirname+'/trail-scene.js','utf8'),scope);
const scene=new scope.window.TrailScene({getContext:()=>null},()=>{});
const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);let n=0;
scene.draw=(type,m,col,alpha=1)=>{assert.ok([...m].every(Number.isFinite));assert.ok(alpha>=0&&alpha<=1);n++;};
scene.z=50;scene.speed=12;
const path=z=>Math.sin(z*.02),hill=z=>Math.sin(z*.01);
for(const item of R.ITEMS){scene.outpostGear={[item.slot]:item.id};for(const clock of [0,.23,1,100]){scene.clock=clock;scene.campOutfit(identity,clock);scene.renderCamp(identity,path,hill);}}
for(const logs of [0,1,5])for(const finale of [0,1])for(const throwTime of [0,.25,.5]){scene.clock=3;scene.bonfire={z:57,logs,finale,throwTime};scene.renderCamp(identity,path,hill);}
scene.shieldTime=4;scene.outpostGear={hat:'headlamp'};scene.sensory={night:1};scene.renderCamp(identity,path,hill);
assert.ok(n>500,'all new models produce visible geometry');
console.log('All Outpost headgear, trails, pets, firepit/log/flame phases and shield transforms are finite');
