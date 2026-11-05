/* Original WebGL scene: meshes, lighting, fog, skinned-by-joints runner, ride models. */
(()=>{'use strict';
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const C=h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);};
const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;}
function model(x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){let c=Math.cos,s=Math.sin;const t=I();t[12]=x;t[13]=y;t[14]=z;const a=new Float32Array([1,0,0,0,0,c(rx),s(rx),0,0,-s(rx),c(rx),0,0,0,0,1]),b=new Float32Array([c(ry),0,-s(ry),0,0,1,0,0,s(ry),0,c(ry),0,0,0,0,1]),d=new Float32Array([c(rz),s(rz),0,0,-s(rz),c(rz),0,0,0,0,1,0,0,0,0,1]),sc=I();sc[0]=sx;sc[5]=sy;sc[10]=sz;return mul(mul(mul(mul(t,b),a),d),sc);}
const trans=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];
function norm(v){let l=Math.hypot(...v)||1;return v.map(x=>x/l);}const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function look(eye,at){let z=norm(sub(eye,at)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);}
function perspective(aspect,fov=60){let f=1/Math.tan(fov*Math.PI/360),near=.1,far=450;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);}
function tri(a,b,c,col,out){const n=norm(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])out.push(...v,...n,...col);}
const primitives={};
function box(){let out=[],v=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];for(let q of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]]){tri(v[q[0]],v[q[1]],v[q[2]],[1,1,1],out);tri(v[q[0]],v[q[2]],v[q[3]],[1,1,1],out);}return out;}
function cylinder(top=1,n=10){let out=[];for(let i=0;i<n;i++){let a=i/n*TAU,b=(i+1)/n*TAU,p=[Math.cos(a)*.5,-.5,Math.sin(a)*.5],q=[Math.cos(b)*.5,-.5,Math.sin(b)*.5],r=[Math.cos(b)*.5*top,.5,Math.sin(b)*.5*top],s=[Math.cos(a)*.5*top,.5,Math.sin(a)*.5*top];tri(p,s,r,[1,1,1],out);tri(p,r,q,[1,1,1],out);tri([0,.5,0],r,s,[1,1,1],out);tri([0,-.5,0],p,q,[1,1,1],out);}return out;}
function sphere(){let out=[];for(let y=0;y<7;y++)for(let i=0;i<12;i++){let get=(j,k)=>{let a=j/7*Math.PI,b=k/12*TAU;return [Math.sin(a)*Math.cos(b)*.5,Math.cos(a)*.5,Math.sin(a)*Math.sin(b)*.5];};let a=get(y,i),b=get(y+1,i),c=get(y+1,i+1),d=get(y,i+1);tri(a,b,c,[1,1,1],out);tri(a,c,d,[1,1,1],out);}return out;}
function ring(){let out=[],n=24;for(let i=0;i<n;i++){let a=i/n*TAU,b=(i+1)/n*TAU;const v=(r,t,z)=>[Math.cos(t)*r,Math.sin(t)*r,z];for(const z of [-.065,.065]){tri(v(.73,a,z),v(.92,a,z),v(.92,b,z),[1,1,1],out);tri(v(.73,a,z),v(.92,b,z),v(.73,b,z),[1,1,1],out);}for(const r of [.73,.92]){tri(v(r,a,-.065),v(r,a,.065),v(r,b,.065),[1,1,1],out);tri(v(r,a,-.065),v(r,b,.065),v(r,b,-.065),[1,1,1],out);}}return out;}
function star(){let out=[],v=Array.from({length:10},(_,i)=>{let a=i/10*TAU+Math.PI/2,r=i%2?.22:.5;return [Math.cos(a)*r,Math.sin(a)*r];});for(let i=0;i<10;i++){const a=v[i],b=v[(i+1)%10];for(const z of [-.05,.05])tri([0,0,z],[...a,z],[...b,z],[1,1,1],out);tri([...a,-.05],[...a,.05],[...b,.05],[1,1,1],out);tri([...a,-.05],[...b,.05],[...b,-.05],[1,1,1],out);}return out;}
const CREST_PATH=[{lane:0,high:false},{lane:1,high:false},{lane:1,high:true},{lane:0,high:false},{lane:-1,high:true},{lane:-1,high:false}];
primitives.ring=ring();primitives.star=star();primitives.box=box();primitives.cone=cylinder(0);primitives.cyl=cylinder();primitives.ball=sphere();
function merge(out,type,m,col){const p=primitives[type];for(let i=0;i<p.length;i+=9){let v=trans(m,p.slice(i,i+3)),n=norm([m[0]*p[i+3]+m[4]*p[i+4]+m[8]*p[i+5],m[1]*p[i+3]+m[5]*p[i+4]+m[9]*p[i+5],m[2]*p[i+3]+m[6]*p[i+4]+m[10]*p[i+5]]);out.push(...v,...n,...col);}}
const path=z=>Math.sin(z*.021)*7+Math.sin(z*.007)*12;
const hill=z=>Math.sin(z*.026)*.65+Math.sin(z*.008)*1.2;
const THEMES={forest:{sky:'#a5cee0',grass:'#72a968',trees:['#36654f','#438a61','#81a35b'],road:'#d7c29a'},canyon:{sky:'#e9b18f',grass:'#ba8758',trees:['#b56446','#d89554','#687c51'],road:'#e6c298'},alpine:{sky:'#a9c8e6',grass:'#d6e6ec',trees:['#315569','#406b7a','#89aab3'],road:'#b8bec2'}};
class TrailScene{
 constructor(canvas,onStatus){this.canvas=canvas;this.onStatus=onStatus;this.z=8;this.lane=0;this.x=0;this.jump=0;this.clock=0;this.state='home';this.course='forest';this.kit='#2257ad';this.skin='#b67850';this.hair='short';this.gear={};this.ride=null;this.speed=0;this.targetSpeed=0;this.boostLeft=0;this.tokens=0;this.dash=false;this.reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;this.onToken=null;this.onEnd=null;this.onComic=null;this.pickFlashes=[];this._resize=()=>this.resize();
 const gl=this.gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl){this.software=canvas.getContext('2d');primitives.cone=cylinder(0,6);primitives.cyl=cylinder(1,7);this.ready=!!this.software;if(!this.ready){onStatus?.('Graphics unavailable; math practice is ready.');return;}this.mesh={};for(const k in primitives)this.mesh[k]=this.buffer(primitives[k]);this.build();window.addEventListener('resize',this._resize);this.resize();let prev=performance.now(),lastDraw=0;const tick=now=>{let dt=this.resumeFrame?0:Math.min(1,(now-prev)/1000);this.resumeFrame=false;prev=now;if(!document.hidden){this.update(dt);if(now-lastDraw>((this.gateUpdate||this.dash||this.stepJob||this.flyJob||this.adversityJob)?65:180)){this.render();lastDraw=performance.now();}}this.af=requestAnimationFrame(tick);};this.af=requestAnimationFrame(tick);return;}this.ready=true;
 const vertex='attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat4 model;uniform mat4 vp;uniform vec3 tint;uniform vec3 sunColor;uniform vec3 shadeColor;uniform float emissive;varying mediump vec3 col;varying mediump vec3 world;varying mediump vec3 surfaceNormal;void main(){vec4 w=model*vec4(p,1.);world=w.xyz;vec3 normal=normalize(mat3(model)*n);surfaceNormal=normal;float light=max(dot(normal,normalize(vec3(-.5,1.,-.7))),0.);col=c*tint*mix(mix(shadeColor,sunColor,light),vec3(1.),emissive);gl_Position=vp*w;}';
 const frag='precision mediump float;varying mediump vec3 col;varying mediump vec3 world;varying mediump vec3 surfaceNormal;uniform vec3 eye;uniform vec3 fog;uniform float opacity;uniform vec3 lampPos;uniform vec3 lampDir;uniform float lampStrength;void main(){vec3 color=col;if(lampStrength>0.01){vec3 delta=world-lampPos;float d=length(delta);float cone=smoothstep(.90,.97,dot(delta/max(d,.01),lampDir));float diffuse=.25+.75*abs(dot(normalize(surfaceNormal),-delta/max(d,.01)));color+=vec3(1.,.83,.46)*lampStrength*cone*diffuse/(1.+.025*d*d);}float f=smoothstep(60.,200.,distance(world,eye));gl_FragColor=vec4(mix(color,fog,f),opacity);}';
 const shader=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};let prog=this.prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('3D renderer failed');gl.useProgram(prog);this.loc={};for(let x of ['model','vp','tint','eye','fog','opacity','sunColor','shadeColor','emissive','lampPos','lampDir','lampStrength'])this.loc[x]=gl.getUniformLocation(prog,x);this.attr=['p','n','c'].map(x=>gl.getAttribLocation(prog,x));this.mesh={};for(const k in primitives)this.mesh[k]=this.buffer(primitives[k]);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);this.build();window.addEventListener('resize',this._resize);this.resize();let prev=performance.now();const tick=now=>{let dt=this.resumeFrame?0:Math.min(1,(now-prev)/1000);this.resumeFrame=false;prev=now;if(!document.hidden){this.update(dt);this.render();}this.af=requestAnimationFrame(tick);};this.af=requestAnimationFrame(tick);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ready=false;onStatus?.('3D paused. Reload to restore graphics; your math progress is saved.');});
 }
 buffer(data,isChunk=false){if(!isChunk&&data.length>10000){const buckets={};for(let i=0;i<data.length;i+=27){let k=Math.floor((data[i+2]+data[i+11]+data[i+20])/60);(buckets[k]||(buckets[k]=[])).push(...data.slice(i,i+27));}return {chunks:Object.entries(buckets).map(([z,a])=>({z:Number(z)*20,...this.buffer(a,true),isChunk:true})),n:data.length/9};}if(this.software)return {data:new Float32Array(data),n:data.length/9};const gl=this.gl,b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,n:data.length/9};}
 resize(){if(!this.ready)return;let r=this.canvas.getBoundingClientRect(),d=this.lowQuality?.8:Math.min(window.devicePixelRatio||1,1.5);this.canvas.width=Math.round(r.width*d);this.canvas.height=Math.round(r.height*d);if(this.gl)this.gl.viewport(0,0,this.canvas.width,this.canvas.height);}
 build(){if(!this.ready)return;const theme=THEMES[this.course],out=[],road=C(theme.road),grass=C(theme.grass),gold=C('#e4b954');let rndseed=42,rnd=()=>{rndseed=(rndseed*1664525+1013904223)>>>0;return rndseed/4294967296;};
 const face=(a,b,c,d,col)=>{tri(a,b,c,col,out);tri(a,c,d,col,out);};
 for(let z=-45;z<2200;z+=5){let cx=path(z),nx=path(z+5),y=hill(z),ny=hill(z+5);for(let side of [-1,1]){let edge=cx+side*3.6,nedge=nx+side*3.6,far=cx+side*90,nfar=nx+side*90;let shade=.88+rnd()*.18;face([edge,y-.06,z],[nedge,ny-.06,z+5],[nfar,ny-1,z+5],[far,y-1,z],grass.map(v=>v*shade));}
 face([cx-3.6,y,z],[cx+3.6,y,z],[nx+3.6,ny,z+5],[nx-3.6,ny,z+5],road.map(v=>v*(.97+rnd()*.06)));
 for(let side of [-1,1]){let a=cx+side*3.65,b=nx+side*3.65;face([a,y+.02,z],[a+side*.13,y+.02,z],[b+side*.13,ny+.02,z+5],[b,ny+.02,z+5],gold);}
 if(z%10===0){for(let side of [-1,1]){let tx=cx+side*(7+rnd()*30),tz=z+rnd()*5,ty=hill(tz)-.3,h=4+rnd()*6;merge(out,'cyl',model(tx,ty+h*.25,tz,.35,h*.5,.35),C('#715744'));let color=C(theme.trees[Math.floor(rnd()*3)]);if(this.course==='canyon'){merge(out,'cyl',model(tx,ty+h*.4,tz,h*.45,h*.9,h*.6,0,rnd()),C('#ac7352'));merge(out,'cone',model(tx,ty+h*.94,tz,h*.45,h*.3,h*.6),C('#d4a16b'));}else{for(let layer=0;layer<3;layer++)merge(out,'cone',model(tx,ty+h*(.4+layer*.2),tz,h*(.78-layer*.17),h*.58,h*(.78-layer*.17)),color.map(v=>v*(.9+layer*.06)));if(this.course==='alpine')merge(out,'cone',model(tx,ty+h*.99,tz,h*.3,h*.35,h*.3),C('#f2f7f5'));}if(rnd()<.35)merge(out,'ball',model(cx+side*(5+rnd()*3),ty+.1,tz,1.1,.7,1.3),C('#92968b'));}}
 if(z%150===0){for(const side of [-1,1]){merge(out,'cyl',model(cx+side*4,y+3,z,.16,6,.16),gold);merge(out,'box',model(cx+side*4,y+5.5,z,1.4,.8,.15),C('#173e73'));}merge(out,'box',model(cx,y+6,z,8.3,.5,.3),gold);merge(out,'box',model(cx,y+5.7,z,4,.7,.2),C('#234c7c'));}
 if(z%15===0&&this.course==='forest'){for(let side of [-1,1]){let fx=cx+side*(4.5+rnd()*2),fz=z+rnd()*3;merge(out,'cyl',model(fx,y+.23,fz,.05,.45,.05),C('#4d7c3b'));merge(out,'ball',model(fx,y+.47,fz,.24,.18,.24),C(rnd()>.5?'#efca61':'#b0c1eb'));}}
 if(z%50===0){for(let s of [-1,1])merge(out,'ball',model(cx+s*5.4,y+.25,z,.5,.5,.5),C('#efc762'));}
 }
 // Creek crossings with plank bridges and low handrails.
 for(let z=80;z<2100;z+=300){let cx=path(z),y=hill(z);merge(out,'box',model(cx,y-.01,z,130,.04,10),C(this.course==='alpine'?'#95c4d8':'#5da9bc'));for(let i=-5;i<=5;i++){let zz=z+i,yy=hill(zz);merge(out,'box',model(path(zz),yy+.1,zz,7.6,.18,.88),C('#ad8861'));for(let side of [-1,1]){if(i%2===0)merge(out,'box',model(path(zz)+side*3.85,yy+.65,zz,.14,1.3,.14),C('#b39369'));merge(out,'box',model(path(zz)+side*3.85,yy+1.25,zz,.17,.14,1.1),C('#d1b87c'));}}}
 // Mountain silhouettes are real meshes, with pale atmospheric coloring.
 for(let i=0;i<35;i++){let z=i*70+50,x=path(z)+(i%2?-1:1)*(60+rnd()*40);merge(out,'cone',model(x,8,z,70,45,70),C(this.course==='canyon'?'#c09170':'#829f9d'));if(this.course==='alpine')merge(out,'cone',model(x,21,z,28,19,28),C('#edf4f6'));}
 if(this.world&&this.gl)for(const mesh of this.world.chunks||[this.world])this.gl.deleteBuffer(mesh.b);this.world=this.buffer(out);
 }
 setCourse(id){if(this.course!==id){this.course=id;this.build();}}
 configure(p){const gear=window.Trails?.GEAR;this.kit=gear?.find(i=>i.id===p.trail.equip.kit)?.color||'#2257ad';this.skin=['#e4ad7f','#b67850','#79503a'][p.trail.skin||0];this.hair=p.trail.hair||'short';this.gear=p.trail.equip;}
 setState(state){this.paused=false;this.state=state;if(state==='home'||state==='question'){this.adversityJob=null;this.panicX=0;this.panicYaw=0;this.injured=false;}if(state==='home'){this.stepJob=null;this.flyJob=null;this.speed=0;this.targetSpeed=0;this.ride=null;this.z=8;this.dash=false;}if(state==='question'){this.targetSpeed=0;this.speed=0;this.ride=null;this.dash=false;this.jump=0;}}
 flyover(seconds=10){this.adversityJob=null;this.panicX=0;this.injured=false;this.stepJob=null;this.flyJob={time:0,duration:this.reduced?2:seconds};this.dash=false;this.ride=null;this.speed=0;this.targetSpeed=0;this.state='flyover';this.z=8;}
 step(meters,done,progress){this.adversityJob=null;this.panicX=0;this.panicYaw=0;this.flyJob=null;this.dash=false;this.ride=null;this.targetSpeed=0;this.state='step';this.stepJob={from:this.z,to:this.z+meters,time:0,duration:this.reduced?.2:1.25,done,progress};}
 burst(ride,seconds){this.paused=false;this.stepJob=null;this.flyJob=null;this.adversityJob=null;this.panicX=0;this.panicYaw=0;this.injured=false;this.ride=ride||null;this.boostLeft=seconds||ride?.seconds||3;this.targetSpeed=ride?.speed||13;this.dash=true;this.state='dash';this.tokens=0;this.burstPoints=0;this.catchCombo=0;this.rideTime=0;this.pickFlashes=[];this.pickGap=Math.max(14,this.targetSpeed*1.1);this.nextPick=this.z+this.targetSpeed*1.2;this.nextRock=this.z+this.targetSpeed*2.7;this.pickLane=0;this.rockLane=-1;this.nextPickIndex=0;}
 // The follow camera looks along +Z: +world X projects to screen-left.
 move(dir){this.lane=clamp(this.lane-dir,-1,1);}
 setback(event,done,progress){this.stepJob=null;this.flyJob=null;this.dash=false;this.ride=null;this.speed=0;this.targetSpeed=0;this.jump=0;this.state='setback';this.injured=false;this.adversityJob={event,time:0,duration:this.reduced?.45:event.id==='ankle'?3.4:3.6,from:this.z,to:Math.max(8,this.z-event.lostMeters),done,progress};}

 hop(){if(this.jump<=0)this.jump=.001;}
 update(dt){if(this.gateUpdate){this.gateUpdate(dt);return;}if(this.paused)return;if(this.dash)dt=Math.min(dt,Math.max(0,this.boostLeft));const previousZ=this.z,previousX=this.x,previousJump=Math.sin(this.jump)*2.1;this.clock+=dt;for(const flash of this.pickFlashes)flash.age+=dt;this.pickFlashes=this.pickFlashes.filter(f=>f.age<.6);if(this.reduced&&this.state==='home')return;if(this.adversityJob){let j=this.adversityJob;j.time+=dt;let t=clamp(j.time/j.duration,0,1),retreat=clamp((t-.23)/.67,0,1),smooth=retreat*retreat*(3-2*retreat);this.z=j.from+(j.to-j.from)*smooth;this.speed=t>.23&&t<.9?6:0;this.panicX=j.event.id==='squirrel'?Math.sin(t*Math.PI)*4.7:j.event.id==='bees'?-Math.sin(t*Math.PI)*2.3:j.event.id==='fish'?Math.sin(t*Math.PI*3)*.25:Math.sin(Math.min(1,t*3)*Math.PI)*.35;this.panicYaw=['squirrel','bees'].includes(j.event.id)&&t>.23&&t<.82?Math.PI:0;this.injured=j.event.id==='ankle'&&t>.5;const cue=j.event.id==='fish'?.46:.22;if(!j.comicFired&&t>=cue){j.comicFired=true;this.onComic?.({fish:'SMACK!',bees:'BEES!',squirrel:'YIKES!',ankle:'OUCH!'}[j.event.id]);}j.progress?.(smooth);if(t>=1){this.adversityJob=null;this.panicX=0;this.panicYaw=0;this.speed=0;this.state=this.injured?'injured':'question';j.done?.();}}else if(this.flyJob){let j=this.flyJob;j.time+=dt;let t=clamp(j.time/j.duration,0,1);this.z=8+125*Math.sin(t*Math.PI);if(t>=1){this.flyJob=null;this.state='intro';this.z=8;}}else if(this.stepJob){let j=this.stepJob;j.time+=dt;let t=clamp(j.time/j.duration,0,1),smooth=t*t*(3-2*t);this.z=j.from+(j.to-j.from)*smooth;this.speed=(j.to-j.from)/j.duration;j.progress?.(smooth);if(t>=1){this.stepJob=null;this.speed=0;this.state='question';j.done?.();}}else{this.speed+=(this.targetSpeed-this.speed)*Math.min(1,dt*5);this.z+=this.speed*dt;}if(this.z>2000)this.z=8;this.x+=(this.lane*1.8-this.x)*Math.min(1,dt*9);if(this.jump>0){this.jump+=dt*3.5;if(this.jump>Math.PI)this.jump=0;}
 if(this.dash){this.rideTime+=dt;this.boostLeft-=dt;while(this.z>=this.nextPick){const pick=CREST_PATH[this.nextPickIndex%CREST_PATH.length],crossing=clamp((this.nextPick-previousZ)/Math.max(.001,this.z-previousZ),0,1),x=previousX+(this.x-previousX)*crossing,jump=previousJump+(Math.sin(this.jump)*2.1-previousJump)*crossing;const caught=Math.abs(x-pick.lane*1.8)<.72&&(pick.high?jump>=1.05:jump<.8);if(caught){this.tokens++;this.catchCombo++;const points=(pick.high?75:25)+Math.min(25,(this.catchCombo-1)*5);this.burstPoints+=points;this.pickFlashes.push({z:this.nextPick,lane:pick.lane,high:pick.high,age:0});this.onToken?.({points,high:pick.high,combo:this.catchCombo,total:this.tokens});}else this.catchCombo=0;this.nextPick+=this.pickGap;this.nextPickIndex++;this.pickLane=CREST_PATH[this.nextPickIndex%CREST_PATH.length].lane;}if(this.z>=this.nextRock){if(Math.abs(this.x-this.rockLane*1.8)<.7&&!this.jump&&!['pack','jet'].includes(this.ride?.id)){this.speed*=.5;this.onStatus?.('Soft landing! Try another lane or jump.');}this.nextRock+=Math.max(32,this.targetSpeed*2.4);this.rockLane=[-1,1,0][this.nextPickIndex%3];}if(this.boostLeft<=0){this.dash=false;this.targetSpeed=0;let cb=this.onEnd;this.onEnd=null;cb?.();}}

 }
 draw(type,m,col,alpha=1,emissive=0){const mesh=typeof type==='string'?this.mesh[type]:type;if(mesh.chunks&&!this.software){for(const chunk of mesh.chunks)if(chunk.z>this.z-40&&chunk.z<this.z+225)this.draw(chunk,m,col,alpha,emissive);return;}if(this.software){this.softDraw(mesh,m,typeof col==='string'?C(col):col,alpha,emissive);return;}const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,mesh.b);this.attr.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12);});gl.uniformMatrix4fv(this.loc.model,false,m);gl.uniform3fv(this.loc.tint,typeof col==='string'?C(col):col);gl.uniform1f(this.loc.opacity,alpha);gl.uniform1f(this.loc.emissive,emissive);if(alpha<1)gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,mesh.n);if(alpha<1)gl.depthMask(true);}
 part(parent,type,x,y,z,sx,sy,sz,col,rx=0,ry=0,rz=0,alpha=1,emissive=0){this.draw(type,mul(parent,model(x,y,z,sx,sy,sz,rx,ry,rz)),col,alpha,emissive);}
 runner(root,phase,ghost=false){let P=(...a)=>this.part(root,...a),kit=this.kit,skin=this.skin,riding=['atv','bike'].includes(this.ride?.id),swing=riding||this.injured?0:Math.sin(phase)*.75;
 P('box',0,1.3,0,.62,.78,.37,kit);P('box',0,1.42,.197,.32,.13,.025,'#efca61');P('box',0,1.1,.197,.24,.22,.02,'#fff3cd');P('box',0,.91,0,.63,.23,.39,'#132d50');P('cyl',0,1.78,0,.2,.2,.2,skin);P('ball',0,2.04,0,.53,.62,.5,skin);P('ball',0,2.23,-.045,.57,.31,.53,'#493326');if(this.hair==='long')P('ball',0,2.04,-.26,.25,.48,.3,'#493326');P('box',0,2.24,0,.58,.07,.53,'#e8bc55');
 for(let side of [-1,1]){let leg=mul(root,model(side*.18,.84,0,1,1,1,this.injured&&side===1?-.7:riding?-1.1:swing*side));this.part(leg,'cyl',0,-.24,0,.2,.52,.2,skin);let shin=mul(leg,model(0,-.48,0,1,1,1,this.injured&&side===1?1.1:riding?1.4:Math.max(0,-side*swing)*.8));this.part(shin,'cyl',0,-.18,0,.17,.4,.17,skin);this.part(shin,'box',0,-.4,.1,.23,.17,.44,this.gear.feet==='goldshoes'?'#f1c44f':'#f7f2df');let arm=mul(root,model(side*.42,1.54,0,1,1,1,this.injured?-1.2:riding?-1.1:-swing*side*.9));this.part(arm,'cyl',0,-.16,0,.21,.35,.21,kit);this.part(arm,'cyl',0,-.37,.08,.15,.3,.15,skin,-.8);}
 this.costume(root,phase);this.campOutfit(root,phase);
 if(this.gear.head==='visor'){P('box',0,2.06,.26,.5,.16,.08,'#142b48');P('box',0,2.07,.31,.4,.1,.03,'#4de3fa');}
 if(this.gear.back==='cape'&&this.ride?.id!=='pack')P('box',0,1.23,-.3,.7,.85,.035,'#e8bc55',Math.sin(phase)*.15+.25);
 }
 costume(root,phase){const P=(...a)=>this.part(root,...a),h=this.outpostGear?.hat?'outpost':this.gear.head,b=this.gear.back,wave=Math.sin(this.clock*5)*.2;
 if(this.gear.kit==='rainbow')for(let i=0;i<5;i++)P('box',0,1.05+i*.13,-.196,.64,.12,.045,['#ed5b71','#f6b84c','#f3df65','#53c4b0','#9b7de0'][i]);
 if(this.gear.kit==='tux'){P('box',0,1.45,.205,.27,.48,.035,'#f4f0de');for(const side of [-1,1])P('cone',side*.09,1.63,.25,.18,.18,.05,'#edbe52',0,0,side*Math.PI/2);P('box',0,1.4,-.2,.18,.5,.04,'#080f1b');}
 if(h==='propeller'){P('ball',0,2.35,0,.75,.4,.7,'#e85e4f');P('cyl',0,2.65,0,.08,.35,.08,'#e9be56');const r=mul(root,model(0,2.84,0,1,1,1,0,this.clock*14));for(let a of [0,Math.PI/2])this.part(r,'box',0,0,0,1.4,.045,.15,'#62dbe0',0,a);}
 if(h==='traffic'){P('box',0,2.36,0,.85,.1,.85,'#f99332');P('cone',0,2.8,0,.72,.95,.72,'#f99332');P('cyl',0,2.71,0,.43,.16,.43,'#fff5dd');}
 if(h==='wizard'){P('cyl',0,2.35,0,1.05,.1,1.05,'#7048ad');P('cone',0,2.92,0,.75,1.2,.75,'#8256b8',0,0,wave*.2);P('star',0,2.8,-.26,.24,.24,.07,'#f3cf64');}
 if(h==='duck'){P('ball',0,2.5,0,.85,.54,.76,'#f4ce4c');P('box',0,2.45,.52,.57,.13,.4,'#f38a36');for(let side of [-1,1])P('ball',side*.24,2.64,.29,.12,.13,.08,'#18304a');}
 if(h==='crown'){P('cyl',0,2.4,0,.76,.25,.76,'#f3c95c');for(let i=0;i<6;i++){let a=i/6*TAU;P('cone',Math.cos(a)*.31,2.66,Math.sin(a)*.31,.18,.4,.18,'#f3c95c');P('ball',Math.cos(a)*.31,2.89,Math.sin(a)*.31,.12,.12,.12,'#ed5b71');}}
 if(h==='ufo'){P('cyl',0,2.58+wave*.3,0,1.35,.16,1.35,'#a5beca');P('ball',0,2.74+wave*.3,0,.6,.5,.6,'#6de6cb');for(let i=0;i<6;i++){let a=i/6*TAU+this.clock;P('ball',Math.cos(a)*.58,2.57+wave*.3,Math.sin(a)*.58,.15,.12,.15,i%2?'#eacc61':'#7af3eb');}}
 if(this.ride?.id!=='pack'){
 if(b==='snail'){P('ball',0,1.25,-.58,1.3,1.35,.72,'#e4a964');for(let i=0;i<14;i++){let a=i*.7,r=.04+i*.026;P('ball',Math.cos(a)*r,1.25+Math.sin(a)*r,-.96,.13,.13,.08,'#8d583d');}}
 if(b==='wings')for(let side of [-1,1]){const w=mul(root,model(side*.35,1.55,-.23,1,1,1,0,side*(.3+wave)));this.part(w,'ball',side*.55,.05,-.08,1.4,.7,.12,'#50bca9',0,0,side*.35);for(let i=0;i<3;i++)this.part(w,'cone',side*(.4+i*.3),-.18,-.09,.28,.65,.1,'#50bca9',0,0,Math.PI+side*.35);}
 if(b==='balloons')for(let i=0;i<3;i++){let x=(i-1)*.65+wave;P('cyl',x*.5,2.05,-.45,.025,1.5,.025,'#e5dfca',0,0,-x*.3);P('ball',x,3.05+(i%2)*.35,-.5,.7,.88,.7,['#e96277','#eec659','#67cfdf'][i]);}}
 if(['flippers','moonboots'].includes(this.gear.feet))for(let side of [-1,1]){const leg=mul(root,model(side*.18,.84,0,1,1,1,['atv','bike'].includes(this.ride?.id)?-1.1:Math.sin(phase)*.75*side));this.part(leg,'box',0,-.77,.2,this.gear.feet==='flippers'?.42:.34,.22,this.gear.feet==='flippers'?.85:.52,this.gear.feet==='flippers'?'#f5bf48':'#b5dce7');}
 }
 dog(root,phase){let P=(...a)=>this.part(root,...a);P('box',0,.48,0,.4,.38,.8,'#ba804a');P('box',0,.68,.38,.35,.38,.37,'#bd8551');P('box',0,.62,.63,.26,.17,.25,'#ead9b8');P('box',0,.65,.77,.16,.12,.06,'#263247');for(let s of [-1,1]){P('box',s*.19,.74,.28,.14,.35,.15,'#65472d',.2);for(let z of [-.24,.23])P('cyl',s*.15,.23,z,.09,.42,.09,'#aa7040',Math.sin(phase+(z>0?0:Math.PI))*s*.6);}P('cyl',0,.65,-.52,.09,.55,.09,'#ba804a',-.8,0,Math.sin(phase)*.3);P('box',0,.62,.24,.45,.09,.1,'#e5c154');}
 squirrel(root,phase){let P=(...a)=>this.part(root,...a);P('ball',0,.4,0,.48,.56,.75,'#9b6541');P('ball',0,.75,.3,.4,.4,.38,'#b47b4b');P('ball',0,.66,.49,.25,.19,.22,'#eed0a0');for(let side of [-1,1]){P('cone',side*.13,.98,.29,.16,.27,.16,'#885135');P('ball',side*.17,.8,.44,.075,.08,.06,'#172a36');for(let z of [-.22,.22])P('cyl',side*.19,.18,z,.1,.35,.1,'#7e5134',Math.sin(phase+z*5)*side*.7);}P('ball',0,.65,-.55,.48,.85,.48,'#ad784a',-.45);P('ball',0,1.05,-.55,.45,.45,.4,'#b98551');}
 bee(root){let P=(...a)=>this.part(root,...a);P('ball',0,0,0,.26,.22,.4,'#edbe40');for(let z of [-.08,.08])P('box',0,0,z,.27,.21,.055,'#253246');for(let side of [-1,1])P('ball',side*.19,.12,-.03,.35,.045,.22,'#e5f6f7',0,0,Math.sin(this.clock*50)*side*.5);P('ball',0,.03,.22,.19,.17,.17,'#253246');}
 fish(root){let P=(...a)=>this.part(root,...a);P('ball',0,0,0,.43,.65,1.05,'#60bbc7');P('cone',0,.36,-.1,.08,.4,.45,'#e7ac63');for(let side of [-1,1]){P('ball',side*.2,.14,.32,.08,.1,.1,'#f8f4dc');P('ball',side*.23,.14,.35,.04,.06,.05,'#20374a');}P('cone',0,0,-.63,.6,.55,.08,'#e7ac63',Math.PI/2);}
 adversity(root){const j=this.adversityJob;if(!j)return;let t=clamp(j.time/j.duration,0,1),z=this.z,cx=path(z),y=hill(z),bounce=Math.sin(this.clock*19)*.12;
 if(j.event.id==='squirrel'){let approach=clamp(t/.32,0,1),sx=cx+(1-approach)*7+(this.panicX||0)*.7,sy=y+Math.pow(1-approach,2)*4.5+Math.max(0,bounce);this.squirrel(model(sx,sy,z+1.1,1.25,1.25,1.25,0,Math.PI),this.clock*19);}
 if(j.event.id==='bees'){for(let i=0;i<12;i++){let a=this.clock*5+i*TAU/12,r=.7+(1-Math.min(1,t*3))*4+i%3*.13;this.bee(model(cx+this.x+(this.panicX||0)+Math.cos(a)*r,y+1.7+Math.sin(a*1.7)*.55,z+.2+Math.sin(a)*r));}}
 if(j.event.id==='fish'){this.draw('ball',model(cx+7,y-.08,z+2,6,.12,4),'#4bafc4');if(t<.85){const f=this.fishPose(t);this.fish(model(f[0],f[1],f[2],1.05,1.05,1.05,0,-Math.PI/2,t>.46?(t-.46)*TAU*3:0));}if(t>.46&&t<.76){for(let i=0;i<7;i++){let a=i/7*TAU;this.draw('star',model(cx+this.x+Math.cos(a)*.65,y+2.1+Math.sin(a)*.55,z+.3,.17,.17,.17,0,0,this.clock),'#f8d36b');}}}
 if(j.event.id==='ankle'){this.draw('ball',model(cx+this.x+.25,y+.12,z+.4,.45,.25,.4),'#879485');if(t<.6){for(let i=0;i<4;i++){let a=i/4*TAU+this.clock*4;this.draw('ball',model(cx+this.x+Math.cos(a)*.5,y+2.5,z+Math.sin(a)*.5,.12,.12,.12),'#f8d36b');}}}
 }
 fishPose(t){const y=hill(this.z),cx=path(this.z),rx=this.x+(this.panicX||0);if(t<=.46){const p=clamp(t/.46,0,1);return [cx+7*(1-p)+rx*p,y+.2+1.84*p+Math.sin(p*Math.PI)*2.3,this.z+2*(1-p)+.3*p];}const p=clamp((t-.46)/.34,0,1);return [cx+rx-2.8*p,y+2.04-1.8*p+Math.sin(p*Math.PI)*.9,this.z+.3-1.2*p];}
 vehicle(root,id){let P=(...a)=>this.part(root,...a),gold='#e9bd51',blue='#245ca0',dark='#18304a';
 if(id==='atv'){P('box',0,.68,0,1.35,.4,1.65,blue);P('box',0,.96,0,.6,.18,.85,dark);P('box',0,1.1,.65,1.1,.1,.12,gold);for(let z of [-.65,.65])for(let x of [-.78,.78]){P('cyl',x,.4,z,.8,.36,.8,'#202a35',0,0,Math.PI/2);P('cyl',x+(x<0?-.2:.2),.4,z,.4,.05,.4,gold,0,0,Math.PI/2);}P('box',0,.85,-.91,.85,.12,.08,'#f35741');}
 if(id==='bike'){P('box',0,.85,0,.55,.38,1.3,'#edb83f');P('box',0,1.03,-.15,.58,.15,.95,dark);for(let z of [-.98,1.02]){P('cyl',0,.49,z,.98,.32,.98,'#182938',0,0,Math.PI/2);for(let side of [-1,1]){P('cyl',side*.18,.49,z,.62,.035,.62,'#c2d9df',0,0,Math.PI/2);P('box',side*.2,.49,z,.05,.72,.07,gold,this.clock*12);P('cyl',side*.23,.82,z-.1,.07,.8,.07,gold,.25);}P('box',0,1.02,z,.65,.12,.52,blue);}P('box',0,1.37,.77,1.15,.1,.12,dark);P('box',0,1.21,.9,.48,.36,.12,'#f6f0d8');P('box',0,.86,-1.29,.4,.13,.08,'#f65f48');P('cyl',.42,.65,-.6,.17,.9,.17,dark,Math.PI/2);P('ball',.42,.65,-1.15,.19,.19,.3,'#d5e5dc');}
 if(id==='pack'){const deploy=clamp((this.rideTime||0)/.65,0,1),unfold=deploy*deploy*(3-2*deploy),pack=mul(root,model(0,0,-.25*(1-unfold),unfold*.7+.3,unfold*.7+.3,unfold*.7+.3));P=(...a)=>this.part(pack,...a);P('box',0,1.3,-.57,.92,.85,.44,dark);P('box',0,1.36,-.82,.58,.5,.09,blue);P('star',0,1.4,-.89,.32,.32,.09,gold);for(const side of [-1,1]){const x=side*(.34+.16*unfold);P('box',side*.23,1.45,-.24,.12,.64,.17,dark);P('cyl',x,1.35,-.62,.4,1.12,.4,gold);P('ball',x,1.94,-.62,.4,.25,.4,blue);P('cyl',x,.89,-.76,.31,.3,.31,dark,-Math.PI/2);P('cyl',x,.89,-.95,.35,.14,.35,'#c7e9ee',-Math.PI/2);const flame=(1.35+Math.sin(this.clock*29)*.16)*unfold;P('cone',x,.89,-1.13-flame*.5,.38,flame,.38,'#ffad3f',-Math.PI/2);P('cone',x,.89,-1.06-flame*.32,.23,flame*.72,.23,'#71e5ff',-Math.PI/2);P('cone',x,.89,-1.03-flame*.17,.12,flame*.43,.12,'#fff4cf',-Math.PI/2);}P('box',0,1.27,-.16,.84,.16,.15,dark);}
 if(id==='jet'){P('ball',0,.2,.1,.8,.65,3.6,blue);P('box',0,.25,-.1,3.7,.12,.7,gold,0,0,-.03);P('cone',0,.2,2.1,.65,.9,.65,'#f2cd66',Math.PI/2);P('box',0,.8,-1.2,.12,1.2,.7,gold,0,0,.15);P('box',0,.25,-1.25,1.7,.13,.4,blue);P('ball',0,.63,.35,.57,.4,1.1,'#71d5e4');for(let x of [-.4,.4])P('cone',x,.1,-2,.25,.8+Math.sin(this.clock*35)*.2,.25,'#6be9fa',-Math.PI/2);}
 }
 render(){if(!this.ready)return;let gl=this.gl,theme=THEMES[this.course],fog=this.sensory?this.sensory.sky:C(theme.sky);if(gl){gl.clearColor(...fog,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);}let z=this.z,y=hill(z),cx=path(z);let home=this.state==='home'||this.state==='intro',flight=this.ride?.id==='jet'?3.5:this.ride?.id==='pack'?1.65*clamp((this.rideTime||0)/.65,0,1):0;
 let eye=home?[cx+8+Math.sin(this.clock*.13)*1.5,y+5.2,z-10]:[cx+this.x*.25,y+4.2+flight*.55,z-(this.ride?10:8)],at=home?[cx,y+1.1,z+4]:[path(z+10)+this.x*.2,y+1.5+flight*.6,z+10];if(!home&&this.canvas.clientWidth<600&&!this.dash&&!this.gateUpdate){eye=[cx+this.x*.25,y+5.5,z-8];at=[path(z+3),y-1,z+3];}if(this.ride?.id==='bike')eye[0]+=2.2;if(this.preview){eye=[cx+2.5,y+2.8,z-4.2];at=[cx,y+1.7,z];}if(this.flyJob){let t=clamp(this.flyJob.time/this.flyJob.duration,0,1);eye=[cx+Math.sin(t*Math.PI*2)*12,y+13+Math.sin(t*Math.PI)*8,z-15];at=[path(z+20),hill(z+20),z+20];}let vp=mul(perspective(this.canvas.width/this.canvas.height,this.sensory?.fov||60),mul(model(0,0,0,1,1,1,0,0,this.reduced?0:(this.sensory?.roll||0)),look(eye,at)));this.lastVP=vp;this.routePath=path;this.routeHill=hill;this.lampPos=[cx+this.x,y+2.3,z+.4];this.lampDir=norm([path(z+9)-cx,-2.4,9]);this.lampStrength=this.outpostGear?.hat==='headlamp'?(this.sensory?.night||0)*2.8:0;if(gl){gl.uniform3fv(this.loc.lampPos,this.lampPos);gl.uniform3fv(this.loc.lampDir,this.lampDir);gl.uniform1f(this.loc.lampStrength,this.lampStrength);gl.uniform3fv(this.loc.sunColor,this.sensory?.sun||[1,1,1]);gl.uniform3fv(this.loc.shadeColor,this.sensory?.shade||[.64,.64,.64]);gl.uniformMatrix4fv(this.loc.vp,false,vp);gl.uniform3fv(this.loc.eye,eye);gl.uniform3fv(this.loc.fog,fog);}else{this.swVP=vp;this.swEye=eye;this.swFog=fog;this.swTriangles=[];}this.draw(this.world,I(),[1,1,1]);this.renderSensory?.(vp,path,hill);this.renderCamp(vp,path,hill);if(this.gateSet){const gz=this.gateSet.z;for(let i=0;i<3;i++){const gx=path(gz)+(1-i)*1.8,gy=hill(gz);for(let side of [-1,1])this.draw('box',model(gx+side*.78,gy+1.25,gz,.12,2.5,.15),'#956339');this.draw('box',model(gx,gy+2.45,gz,1.7,.22,.2),'#e2ba60');} }this.onGateProjection?.(vp,path,hill);
 // Contact shadow gives every character a grounded position.
 let celebrating=this.celebrateUntil>this.clock;const fx=this.sensory,celebration=fx?.celebrate||0,age=1-celebration;let root=model(cx+this.x+(this.panicX||0),y-(this.injured?.32:0)+Math.sin(this.jump)*2.1+flight+(!this.reduced&&fx?Math.abs(Math.sin(this.gateUpdate?(this.gaitTime||0):this.clock*11))*.07+(celebration?Math.abs(Math.sin(age*Math.PI*2))*.6:0):0)+(celebrating?Math.abs(Math.sin(this.clock*4))*.35:0),z,1,1,1,this.ride?.id==='pack'?.16:0,(this.preview&&!this.previewBack?Math.PI+.45:0)+Math.atan2(path(z+1)-path(z),1)+(celebration&&fx.spin&&!this.reduced?age*Math.PI*2:0)+(celebrating&&this.spin?this.clock*4:0)+(this.panicYaw||0),this.injured?.2:0);this.draw('cyl',model(cx+this.x+(this.panicX||0),y+.025,z,1.2,.02,.8),'#6c745e',.27);
 const phase=this.bonfire?0:this.gateUpdate?(this.gaitTime||0):(this.state==='question'&&!fx?this.clock*2:this.clock*(this.speed>1?11:3));if(fx&&!this.reduced)root=mul(root,model(0,0,0,1,1,1,.04+Math.sin(phase)*.025,0,fx.wobble?Math.sin(this.clock*28)*.13*fx.wobble/1.2:fx.roll*.7));let rootRunner=root;if(this.ride?.id==='atv'||this.ride?.id==='bike')rootRunner=mul(root,model(0,.18,0,1,1,1,-.2));
 if(!this.flyJob&&this.ride?.id!=='jet')this.runner(rootRunner,phase);if(this.ride)this.vehicle(root,this.ride.id);if(this.ride?.id==='dog')this.dog(mul(root,model(-1.4,0,.65)),phase);
 this.adversity(root);
 if(this.dash){for(let i=0;i<5;i++){const pick=CREST_PATH[(this.nextPickIndex+i)%CREST_PATH.length],pz=this.nextPick+i*this.pickGap,px=path(pz)+pick.lane*1.8,py=hill(pz)+flight+1.15+(pick.high?1.5:0),ringRoot=model(px,py,pz,1,1,1,0,Math.sin(this.clock*2+i)*.18);this.part(ringRoot,'ring',0,0,0,1,1,1,pick.high?'#71e5ff':'#f7ce61');this.part(ringRoot,'star',0,0,0,.72,.72,.72,'#f7ce61',0,this.clock*2);for(const side of [-1,1])this.part(ringRoot,'box',side*.78,-.58,0,.13,.6,.08,'#2257ad',0,0,side*.3);}if(!['pack','jet'].includes(this.ride?.id)){const rz=this.nextRock;this.draw('ball',model(path(rz)+this.rockLane*1.8,hill(rz)+.35,rz,1,.7,.8),'#7b8580');}for(const f of this.pickFlashes){for(let i=0;i<5;i++){let a=i/5*TAU;this.draw('star',model(path(f.z)+f.lane*1.8+Math.cos(a)*f.age*1.8,hill(f.z)+flight+1.15+(f.high?1.5:0)+f.age*2+Math.sin(a)*f.age,f.z,.16,.16,.16,0,0,this.clock),'#ffe7a3',1-f.age/.6);}}}
 if(this.ride){for(let i=0;i<18;i++){let pz=z-i*.65,x=cx+this.x+Math.sin(i*2.7+this.clock*10)*.6;this.draw('ball',model(x,y+.35+flight+Math.sin(i)*.3,pz,.09,.09,.4),'#f8d66b',Math.max(.1,1-i/20));}}
 if(this.software)this.softFlush();
 }
 // One persistent GPU buffer for all celebration sprites. No texture downloads.
 renderJuice(vp,path,hill){
  const f=this.sensory;if(!f)return;
  const z=this.z;
  if(f.pop){
   const p=f.pop,t=p.age/.45,k=1+.35*t,x=path(p.z)+p.x,y=hill(p.z);
   this.draw('box',model(x,y+1.25+1.2*k,p.z,1.7*k,.22*k,.2*k),'#ffe49a',1-t);
   for(const side of [-1,1])this.draw('box',model(x+side*.78*k,y+1.25,p.z,.12*k,2.4*k,.15*k),'#e7ba65',1-t);
  }
  if(!this.particleData){
   this.particleData=new Float32Array(90*30*9);
   this.particleMesh=this.software?{data:this.particleData,n:0}:{b:this.gl.createBuffer(),n:0};
  }
  let n=0;
  const push=(x,y,z,col)=>{
   const d=this.particleData;d[n++]=x;d[n++]=y;d[n++]=z;d[n++]=0;d[n++]=1;d[n++]=0;
   for(let k=0;k<3;k++)d[n++]=col[k];
  };
  for(const p of f.pool){
   if(p.life<=0)continue;
   const size=(.09+.05*p.life)*Math.min(1,p.life/.2),col=p.kind===2?[.38,.7,.31]:p.kind===1?[1,.48,.16]:[1,.85,.28];
   if(p.kind===0){
    for(let i=0;i<10;i++){
     const a=i/10*TAU,b=(i+1)/10*TAU,ra=i%2?size*.4:size,rb=(i+1)%2?size*.4:size;
     push(p.x,p.y,p.z,col);
     push(p.x+Math.cos(a)*ra,p.y+Math.sin(a)*ra,p.z,col);
     push(p.x+Math.cos(b)*rb,p.y+Math.sin(b)*rb,p.z,col);
    }
   }else{
    const w=p.kind===2?size*.2:size;
    for(const v of [[-w,-size],[w,-size],[w,size],[-w,-size],[w,size],[-w,size]])push(p.x+v[0],p.y+v[1],p.z,col);
   }
  }
  this.particleMesh.n=n/9;
  if(n){
   if(this.software)this.particleMesh.data=this.particleData.subarray(0,n);
   else{
    const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.particleMesh.b);
    if(!this.particleAllocated){gl.bufferData(gl.ARRAY_BUFFER,this.particleData.byteLength,gl.DYNAMIC_DRAW);this.particleAllocated=true;}
    gl.bufferSubData(gl.ARRAY_BUFFER,0,this.particleData.subarray(0,n));
   }
   this.draw(this.particleMesh,I(),[1,1,1],1,1);
  }
  // Only local lamps and fireflies; emissive tints stay warm at night.
  if(f.night>.03){
   const lamp=this.software?'box':'ball';
   for(let i=0;i<8;i++){
    const pz=Math.floor(z/12)*12+i*12+10;
    for(const side of [-1,1]){
     const x=path(pz)+side*4.3,gy=hill(pz);
     this.draw('box',model(x,gy+.8,pz,.1,1.6,.1),'#715b42');
     this.draw(lamp,model(x,gy+1.65,pz,.35,.5,.35),'#ffdb77',f.night,1);
     this.draw(lamp,model(x,gy+1.65,pz,.8,1,.8),'#e9b65e',f.night*.12,1);
    }
   }
   for(let i=0;i<18;i++){
    const pz=z+5+(i*7)%65,x=path(pz)+Math.sin(i*8.2+this.clock*.5)*7,yy=hill(pz)+1.5+Math.sin(i+this.clock)*.6;
    this.draw('box',model(x,yy,pz,.055,.055,.055),'#ffe897',f.night*(.5+.5*Math.sin(this.clock*2+i)),1);
   }
  }
  this.onSensoryProjection?.(vp,path,hill);
 }
 campOutfit(root,phase){
  const id=this.outpostGear?.hat;if(!id)return;const P=(...a)=>this.part(root,...a),gold='#f3c863';
  if(id==='stetson'){
   P('cyl',0,2.3,0,1.08,.07,.88,'#ad7b45');P('cyl',0,2.5,0,.64,.38,.59,'#bf955f');P('cyl',0,2.39,0,.67,.11,.62,'#58452d');
  }else if(id==='bear-beanie'){
   P('ball',0,2.36,0,.71,.43,.64,'#a67751');P('cyl',0,2.25,0,.73,.12,.66,'#d2a273');
   for(const side of [-1,1]){P('ball',side*.27,2.58,0,.24,.24,.18,'#a67751');P('ball',side*.27,2.6,.08,.12,.13,.06,'#ebc7a1');P('ball',side*.11,2.37,.3,.055,.055,.03,'#152b3c');}
  }else if(id==='headlamp'){
   P('cyl',0,2.27,0,.65,.12,.6,'#163b65');P('box',0,2.3,.3,.35,.25,.18,'#567b8d');P('ball',0,2.3,.41,.22,.22,.08,'#fff1b4',0,0,0,1,1);
  }else if(id==='golden-crown'){
   P('cyl',0,2.32,0,.77,.17,.7,gold);
   for(let i=0;i<5;i++){const a=i/5*TAU;P('cone',Math.cos(a)*.3,2.56,Math.sin(a)*.3,.2,.4,.18,gold);P('ball',Math.cos(a)*.3,2.77,Math.sin(a)*.3,.09,.09,.09,'#89e3f2');}
  }
 }
 renderCamp(vp,path,hill){
  const gear=this.outpostGear,z=this.z,cx=path(z),y=hill(z),night=this.sensory?.night||0;
  if(gear?.hat==='headlamp'&&night>.03){
   // The cone shows the beam in air; the fragment shader lights real surfaces.
   this.draw('cone',model(cx+this.x,y+1.5,z+3,1.8,6,1.8,-1.3),'#fff0ba',night*.055,1);
  }
  if(gear?.trailEffect&&this.speed>1&&!this.bonfire&&!this.reduced){
   const colors=['#ff788c','#fbd06c','#86e2b7','#75dced','#b8a1ff'],n=this.lowQuality?6:12;
   for(let i=0;i<n;i++){
    const t=((this.clock*1.7+i/n)%1),pz=z-t*4-.3,x=path(pz)+this.x+(i%2?-.24:.24)+Math.sin(i*4)*t*.35,yy=hill(pz)+.08;
    if(gear.trailEffect==='pinecone-dust')this.draw('cone',model(x,yy+t*.22,pz,.10*(1-t),.16*(1-t),.10*(1-t),0,i),'#bf9864',1-t);
    else if(gear.trailEffect==='golden-sparks')this.draw('star',model(x,yy+t*.7,pz,.15*(1-t),.15*(1-t),.1,0,this.clock+i),'#ffe18b',1-t,1);
    else if(gear.trailEffect==='rainbow-fireflies')this.draw(this.software?'box':'ball',model(x+Math.sin(this.clock*3+i)*.25,yy+.3+t,pz,.1,.1,.1),colors[i%5],1-t,1);
    else{
     this.draw('box',model(x,yy+.12,pz,.035,.035,.35*(1-t),0,.4),'#87efff',1-t,1);
     this.draw('box',model(x+.055,yy+.12,pz-.19,.035,.035,.22*(1-t),0,-.6),'#fff6c3',1-t,1);
    }
   }
  }
  if(gear?.companion){
   const id=gear.companion,bob=this.reduced?0:Math.sin(this.clock*5)*.1,pz=z-1.1;
   const root=model(path(pz)+this.x+1.15,hill(pz)+(id==='golden-eagle'?1.35:.5)+bob,pz,.8,.8,.8,0,Math.atan2(path(z+1)-path(z),1));
   const P=(...a)=>this.part(root,...a),ball=this.software?'box':'ball';
   if(id==='river-otter'){
    P(ball,0,.1,0,.55,.45,.9,'#916647');P(ball,0,.42,.4,.43,.4,.4,'#b38458');
    P('cone',0,.05,-.65,.22,.75,.2,'#916647',-Math.PI/2);
    for(const side of [-1,1]){P(ball,side*.17,.58,.39,.15,.15,.1,'#81593e');P(ball,side*.09,.46,.59,.05,.06,.03,'#14283a');P('box',side*.17,.32,.59,.26,.015,.02,'#f4dbaf',0,0,side*.15);P(ball,side*.22,-.05,.3,.18,.16,.25,'#c49b70');}
    P(ball,0,.34,.6,.21,.14,.08,'#ead3ac');P(ball,0,.39,.65,.07,.05,.03,'#183248');
   }else if(id==='camp-badger'){
    P(ball,0,.15,0,.7,.45,.82,'#6c7985');P(ball,0,.35,.45,.5,.38,.55,'#e4e6dc');
    for(const side of [-1,1]){P('box',side*.13,.4,.7,.1,.28,.07,'#26343c',0,0,side*.15);P(ball,side*.2,.52,.4,.14,.15,.13,'#53616e');for(const zz of [-.25,.28])P('box',side*.25,-.08,zz,.16,.2,.2,'#354751');}
    P(ball,0,.27,.74,.13,.1,.08,'#152a3d');
   }else if(id==='golden-eagle'){
    P(ball,0,.1,0,.4,.48,.6,'#a17a3c');P(ball,0,.42,.22,.34,.34,.33,'#f1e9cb');P('cone',0,.38,.46,.16,.3,.14,'#efbd55',Math.PI/2);
    const flap=this.reduced?0:Math.sin(this.clock*7)*.42;
    for(const side of [-1,1]){P('box',side*.48,.16,0,.75,.09,.48,'#cda452',0,0,side*flap);for(let k=0;k<3;k++)P('box',side*(.78+k*.055),.1,-.13+k*.13,.35,.07,.13,'#efcc78',0,side*.25,side*flap);P(ball,side*.11,.46,.36,.045,.05,.04,'#162b40');P('cone',side*.1,-.22,.08,.07,.2,.07,'#e9b652',Math.PI);}
   }
  }
  if(this.shieldTime>0){
   this.draw('ball',model(cx+this.x,y+1.2,z,1.55,2.8,1.55),'#78e4f1',.1,1);
   this.draw('ring',model(cx+this.x,y+1.2,z,1.15,1.6,.4,0,Math.sin(this.clock)*.1),'#a4f4ff',.35,1);
  }
  const b=this.bonfire;if(!b)return;
  const root=model(path(b.z),hill(b.z),b.z),P=(...a)=>this.part(root,...a),stone=this.software?'box':'ball';
  P('cyl',0,.08,0,2.8,.18,2.8,'#2c2930');
  for(let i=0;i<12;i++){const a=i/12*TAU;P(stone,Math.cos(a)*1.5,.25,Math.sin(a)*1.5,.6,.5,.5,'#929da0',0,a);}
  for(let i=0;i<2+b.logs;i++)P('cyl',Math.sin(i)*.3,.25+i*.065,Math.cos(i)*.25,.28,2,.28,'#8f5d38',0,i*.6,Math.PI/2);
  if(b.throwTime>0){const t=1-b.throwTime/.5;this.draw('cyl',model(cx+this.x*(1-t),y+.8+Math.sin(t*Math.PI)*2,z+7*t,.25,1.25,.25,t*5,0,Math.PI/2),'#bd8850');}
  const h=1.1+b.logs*.52+(b.finale?1.3:0),flicker=this.reduced?1:1+Math.sin(this.clock*17)*.045;
  for(let i=0;i<5;i++){
   const a=i/5*TAU,xx=Math.cos(a)*.45,zz=Math.sin(a)*.45,hh=h*(i? .7:1)*flicker;
   P('cone',xx,.3+hh/2,zz,.85,hh,.85,'#f58235',0,0,Math.sin(this.clock*9+i)*.06,.86,1);
   P('cone',xx,.3+hh*.34,zz,.44,hh*.68,.44,'#ffda6e',0,0,0,1,1);
  }
 }
 softDraw(mesh,m,tint,alpha,emissive=0){if(mesh.chunks){for(const ch of mesh.chunks)if(ch.z>this.z-40&&ch.z<this.z+115)this.softDraw(ch,m,tint,alpha,emissive);return;}const a=mesh.data,vp=this.swVP,W=this.canvas.width,H=this.canvas.height,znear=this.z-20,zfar=this.z+115,isWorld=!!mesh.isChunk;for(let i=0;i<a.length;i+=27){if(isWorld&&(a[i+2]<znear||a[i+2]>zfar))continue;let pts=[],depth=0,world;let invalid=false;for(let k=0;k<3;k++){let j=i+k*9,v=isWorld?[a[j],a[j+1],a[j+2]]:trans(m,[a[j],a[j+1],a[j+2]]);if(k===0)world=v;let x=vp[0]*v[0]+vp[4]*v[1]+vp[8]*v[2]+vp[12],y=vp[1]*v[0]+vp[5]*v[1]+vp[9]*v[2]+vp[13],w=vp[3]*v[0]+vp[7]*v[1]+vp[11]*v[2]+vp[15];if(w<.12){invalid=true;break;}pts.push([(x/w*.5+.5)*W,(-y/w*.5+.5)*H]);depth+=w;}if(invalid||pts.every(p=>p[0]<0)||pts.every(p=>p[0]>W)||pts.every(p=>p[1]<0)||pts.every(p=>p[1]>H))continue;let normal=norm([m[0]*a[i+3]+m[4]*a[i+4]+m[8]*a[i+5],m[1]*a[i+3]+m[5]*a[i+4]+m[9]*a[i+5],m[2]*a[i+3]+m[6]*a[i+4]+m[10]*a[i+5]]),light=Math.max(0,dot(normal,[-.38,.76,-.53])),dist=Math.hypot(...sub(world,this.swEye)),fog=clamp((dist-60)/140,0,1);fog=fog*fog*(3-2*fog);let spot=0;if(this.lampStrength){const delta=sub(world,this.lampPos),distLamp=Math.hypot(...delta),dir=norm(delta),cone=clamp((dot(dir,this.lampDir)-.9)/.07,0,1);spot=this.lampStrength*cone*cone*(3-2*cone)*(.25+.75*Math.abs(dot(normal,dir)))/(1+.025*distLamp*distLamp);}let rgb=[0,1,2].map(k=>Math.round((a[i+6+k]*tint[k]*(emissive?1:this.sensory?(this.sensory.shade[k]*(1-light)+this.sensory.sun[k]*light):(.64+.36*light))*(1-fog)+spot*[1,.83,.46][k]*(1-fog)+this.swFog[k]*fog)*255));if(Math.abs((pts[1][0]-pts[0][0])*(pts[2][1]-pts[0][1])-(pts[2][0]-pts[0][0])*(pts[1][1]-pts[0][1]))<1.2)continue;this.swTriangles.push({pts,depth:depth/3,color:'rgba('+rgb.join(',')+','+alpha+')'});}}
 softFlush(){let c=this.software,w=this.canvas.width,h=this.canvas.height,grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,this.sensory?'rgb('+this.sensory.sky.map(x=>Math.round(x*255)).join(',')+')':THEMES[this.course].sky);grad.addColorStop(1,this.sensory?'rgb('+this.sensory.sky.map(x=>Math.round(x*255)).join(',')+')':'#eff0d8');c.fillStyle=grad;c.fillRect(0,0,w,h);c.fillStyle='#fff1cb99';c.beginPath();c.arc(w*.74,h*.23,42,0,TAU);c.fill();this.swTriangles.sort((a,b)=>b.depth-a.depth);for(const t of this.swTriangles){c.fillStyle=t.color;c.beginPath();c.moveTo(...t.pts[0]);c.lineTo(...t.pts[1]);c.lineTo(...t.pts[2]);c.closePath();c.fill();c.lineWidth=.45;c.strokeStyle=t.color;c.stroke();}}
}
window.TrailScene=TrailScene;
})();



