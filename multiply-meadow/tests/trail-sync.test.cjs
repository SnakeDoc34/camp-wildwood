const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const script=fs.readFileSync(__dirname+'/../trail-app.js','utf8');const sync=script.slice(script.lastIndexOf(';(()=>{'));
const legacy='study-sync-trail', base=legacy+'-cloud-v1', token='SYNTHETIC_TOKEN_12345678';
assert.equal(token.length,24);
function env({seed={},hash='',slot='1',chosen='2',confirm=true,response=200}={}){
 const storage={...seed}; const localStorage=new Proxy(storage,{get:(o,k)=>k==='getItem'?key=>o[key]??null:k==='setItem'?(key,value)=>{o[key]=String(value)}:k==='removeItem'?key=>delete o[key]:o[k]});
 const runner={value:slot,options:[{textContent:'Runner 1'},{textContent:'Runner 2'},{textContent:'Runner 3'}],addEventListener:(k,fn)=>runner[k]=fn};
 const window={crypto:{randomUUID:()=>require('node:crypto').randomUUID()}}, calls=[], button={style:{}};
 let answer=confirm, code=response, hashCleared=false;
 const ctx={window,crypto:window.crypto,localStorage,location:{hash,pathname:'/',search:'?test'},history:{replaceState:()=>{hashCleared=true}},document:{querySelector:()=>runner,createElement:()=>button,body:{append(){}}},prompt:()=>chosen,confirm:()=>answer,alert(){},fetch:async(url,opts)=>{calls.push({url,body:JSON.parse(opts.body)});return {status:code,ok:code===200,text:async()=>code===200?'saved':'err'}},AbortController,setTimeout:()=>1,clearTimeout(){},setInterval(){},addEventListener(){}};
 vm.runInNewContext(sync,ctx);return{window,storage,runner,calls,button,choose:v=>answer=v,respond:v=>code=v,get hashCleared(){return hashCleared}};
}
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 let e=env({seed:{[legacy]:'old-token',[legacy+':old-id']:'{"id":"old-id"}'}});
 assert.equal(e.calls.length,0);assert.equal(e.storage[legacy+':old-id'],'{"id":"old-id"}');assert.match(e.button.textContent,/re-pair/);
 e=env({hash:'#study='+token+'-2',seed:{[legacy+':old-id']:'{"id":"old-id"}'}});
 assert(e.hashCleared);const b=JSON.parse(e.storage[base]);assert.equal(b.code,token);assert.equal(b.slot,'1');assert.equal(e.calls.length,0);
 e.window.recordFamilyAnswer('Math','6 × 4',true);assert.equal(e.calls.length,0);
 e.window.beginFamilyTrailSession();e.window.recordFamilyAnswer('Math','6 × 4',true,false,false,1000);await tick();
 assert.equal(e.calls.length,1);assert.match(e.calls[0].url,/run\.app\/submit$/);assert.equal(e.calls[0].body.code,token);assert.equal(e.calls[0].body.game,'trail');assert.equal(e.calls[0].body.rows[0].result,'Correct');assert.equal(e.calls[0].body.rows[0].ms,1000);assert.equal(e.storage[legacy+':old-id'],'{"id":"old-id"}');assert.equal(Object.keys(e.storage).filter(k=>k.startsWith(base+':')).length,0);
 e.choose(false);e.window.beginFamilyTrailSession();e.window.recordFamilyAnswer('Math','7 × 4',false);await tick();assert.equal(e.calls.length,1);
 e.choose(true);e.runner.value='0';e.runner.change();e.window.beginFamilyTrailSession();e.window.recordFamilyAnswer('Math','7 × 4',false);await tick();assert.equal(e.calls.length,1);
 e.runner.value='1';e.runner.change();e.window.beginFamilyTrailSession();e.respond(403);e.window.recordFamilyAnswer('Math','8 × 4',false);await tick();assert.equal(e.calls.length,2);assert.equal(Object.keys(e.storage).filter(k=>k.startsWith(base+':')).length,1);assert.match(e.button.textContent,/re-pair/);
 let re=env({seed:e.storage,hash:'#study='+('Z'.repeat(24))+'-2'});assert.equal(re.calls.length,0);assert.equal(Object.keys(re.storage).filter(k=>k.startsWith(base+':')).length,1);
 console.log('PASS: legacy preservation, suffix parsing, no autosend before confirmation, verified-run routing, guest/runner isolation, rejected attempt retention, repair quarantine');
})().catch(err=>{console.error(err);process.exitCode=1});
