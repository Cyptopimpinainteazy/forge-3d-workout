'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),E=require('../calisthenics-engine.js'),fs=require('node:fs'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
const T=()=>require('../train-engine.js');
const cfg={mode:'superset',level:0,equipment:['floor'],minutes:15,rounds:3,work:20,rest:45,warmup:true,cooldown:true,first:'cali-wall-push-up',second:'cali-bodyweight-squat'};
const step=E.step('cali-wall-push-up',1,10,45),stamp=Date.UTC(2026,11,30,12),act={id:'train-fixture',name:'Fixture',items:[step,E.step('cali-standing-alternating-knee-lift',1,20,30)],startedAt:stamp,records:[]};
test('TRAIN builds alternating A/B supersets with shorter transitions, actual round rests and a bounded time budget',()=>{
 const t=T(),r=t.build(cfg),body=r.items.filter(s=>!['warmup','mobility'].includes(E.byId(s.id).category));
 a.deepEqual(body.map(s=>s.id),Array(3).fill([cfg.first,cfg.second]).flat());
 a.deepEqual(body.map(s=>s.rest),[15,45,15,45,15,45]);
 a.ok(t.estimate(r)<=900);a.ok(E.validRoutine(r));
 a.throws(()=>t.build({...cfg,second:cfg.first}),/distinct/);
 a.throws(()=>t.build({...cfg,exclude:['chest']}),/compatible/);
 a.throws(()=>t.build({...cfg,minutes:5,rounds:6}),/budget/);
});
test('HIIT repeats genuine timed rounds and respects exclusions; prep and mobility are optional',()=>{
 const t=T(),r=t.build({...cfg,mode:'hiit',rounds:2,minutes:10,warmup:false,cooldown:false});
 a.ok(r.items.every(s=>E.byId(s.id).category==='interval'&&E.byId(s.id).mode==='timed'&&s.target===20&&s.rest===45&&s.sets===1));
 a.deepEqual(r.items.slice(0,r.items.length/2),r.items.slice(r.items.length/2));a.ok(t.estimate(r)<=600);
 a.throws(()=>t.build({...cfg,mode:'hiit',exclude:['quads','abs','side-delts','front-delts','calves','chest','glutes']}),/compatible/);
});
test('timer is deadline based, pause persists remaining time, bounded rest extension and expiration never log a set',()=>{
 const t=T(),ready=t.clock(act),prep=t.begin(ready,'prep',5,stamp);
 a.equal(t.remaining(prep,stamp+2000),3);
 const paused=t.toggle(prep,stamp+2000);a.equal(t.remaining(paused,stamp+900000),3);
 const resumed=t.toggle(paused,stamp+900000);a.equal(t.remaining(resumed,stamp+902000),1);
 a.equal(t.remaining(resumed,stamp+904000),0);a.equal(act.records.length,0);
 const rest=t.begin(ready,'rest',285,stamp);a.equal(t.remaining(t.extend(rest,stamp),stamp),300);
 a.ok(E.validData({...E.defaults(),active:{...act,clock:paused}}));
 a.equal(E.validData({...E.defaults(),active:{...act,clock:{...paused,key:'9:0'}}}),false);
});
test('skipped sets advance without credit, partial workout stays incomplete and skipped metadata validates',()=>{
 const active={...act,skipped:[{index:0,set:0}]};a.equal(E.nextSet(active).index,1);
 active.records=[{index:1,set:0,value:13,effort:'ideal',ts:stamp+12000}];
 a.equal(E.nextSet(active),null);const session=E.session(active,'home',stamp+13000);
 a.equal(session.complete,false);a.equal(session.completedSets,1);a.equal(session.items.length,1);a.equal(session.items[0].rows[0].seconds,13);
 a.equal(E.validData({...E.defaults(),active:{...active,skipped:[{index:1,set:0}]}}),false);
});
test('progression suggests small user-approved increases only after two controlled matching sessions, never low-recovery or hard efforts',()=>{
 const t=T(),record=(id,effort='ideal',value=10,ts=stamp)=>({id,source:'calisthenics',complete:true,startedAt:ts,items:[{exId:step.id,rows:[{type:'work',done:true,reps:value,effort}]}]});
 const good=[record('a','easy',10,stamp),record('b','ideal',10,stamp-86400000)];
 a.deepEqual(t.progress(step,good,{readiness:.95,low:false,now:stamp}).target,11);
 a.equal(t.progress(step,good.slice(0,1),{readiness:1,now:stamp}).target,10);
 a.equal(t.progress(step,good,{readiness:.3,low:true,now:stamp}).action,'reduce');
 a.equal(t.progress(step,[record('c','hard',10),good[1]],{readiness:1,now:stamp}).action,'reduce');
 a.equal(t.progress(E.step('cali-standing-alternating-knee-lift',1,20,30),good,{readiness:1,now:stamp}).target,20);
 a.equal(t.progress(step,good,{readiness:1,now:stamp+43*86400000}).target,10);
 a.equal(t.progress(step,good,{readiness:1,now:stamp-2*86400000}).target,10);
});
test('active clock and skip state round trip safely through existing encrypted backup, with legacy active accepted',async()=>{
 const t=T(),cali=E.defaults();cali.active={...act,skipped:[],clock:t.toggle(t.begin(t.clock(act),'prep',5,stamp),stamp+1000)};
 const src=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').match(/<script id="backup-engine">([\s\S]*?)<\/script>/)[1];
 const c=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,btoa,atob,CaliEngine:E});vm.runInContext(src,c);
 const items=new Map(),s={getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,String(v)),removeItem:k=>items.delete(k)};
 const state={profile:{calisthenics:cali},sessions:[],active:null,plan:null};s.setItem('forge3d.state.v1',JSON.stringify(state));
 const envelope=await c.forgeEncrypt(c.forgeBackup(s),'test-clock-password-41');s.removeItem('forge3d.state.v1');c.forgeRestore(s,await c.forgeDecrypt(envelope,'test-clock-password-41'));
 a.deepEqual(JSON.parse(s.getItem('forge3d.state.v1')),state);a.ok(E.validData({...cali,active:act}));
});
test('guided working records contribute immediately to muscle workload while warm-up and skipped sets do not',()=>{
 const active={...act,items:[E.step('cali-easy-marching',1,20,15),step,E.step('cali-standing-alternating-knee-lift',1,20,30)],records:[{index:0,set:0,value:10,effort:'ideal',ts:stamp},{index:1,set:0,value:8,effort:'ideal',ts:stamp+1000}],skipped:[{index:2,set:0}]};
 const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8'),source=html.slice(html.indexOf('function allDone(){'),html.indexOf('function refreshDone()'));
 const c=vm.createContext({S:{profile:{calisthenics:{active}},sessions:[],active:null},CaliEngine:E,byId:E.byId,activeGym:()=>({id:'home'})});vm.runInContext(source,c);const rows=JSON.parse(JSON.stringify(c.allDone()));
 a.equal(rows.length,1);a.equal(rows[0].m,'chest');a.equal(rows[0].reps,8);a.equal(c.S.sessions.length,0);
 c.S.profile.calisthenics.active={...active,records:null};a.equal(c.allDone().length,0);
});
test('HTTP serves real mapped MP4 bytes and byte ranges without exposing private source paths',async()=>{
 const {createForgeServer}=require('../server/app.cjs'),server=createForgeServer({staticOnly:true});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+server.address().port;
 try{const clip=await fetch(root+'/wall-pushup.mp4',{headers:{Range:'bytes=0-31'}});a.equal(clip.status,206);a.equal(clip.headers.get('content-type'),'video/mp4');a.match(clip.headers.get('content-range'),/^bytes 0-31\//);a.equal((await clip.arrayBuffer()).byteLength,32);
 a.equal((await fetch(root+'/wall-pushup.mp4',{headers:{Range:'bytes=99999999-'}})).status,416);a.equal((await fetch(root+'/server/app.cjs')).status,404);a.equal((await fetch(root+'/train-engine.js')).status,200);
 }finally{await new Promise(r=>server.close(r));}
});

test('FULL canonical state guard refuses stale timer writes even when active session is identical',()=>{
 const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8'),source=html.slice(html.indexOf("const LOCAL_KEY="),html.indexOf('async function saveDoc'));
 const initial={profile:{calisthenics:{active:act,routines:[]}},plan:null,sessions:[],active:null},map=new Map([['forge3d.state.v1',JSON.stringify(initial)]]),localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v))};const S={},ctx=vm.createContext({S,localStorage,DEF_PROFILE:()=>({}),setStatus:()=>{}});vm.runInContext(source,ctx);
 a.equal(ctx.loadLocal(),true);a.equal(ctx.localStateMatches(),true);
 const newer=structuredClone(initial);newer.profile.calisthenics.routines.push({name:'Another tab routine'});localStorage.setItem('forge3d.state.v1',JSON.stringify(newer));
 S.profile.calisthenics.active.clock=T().clock(act);
 a.equal(ctx.localStateMatches(),false);a.equal(ctx.persistLocal(),false);a.deepEqual(JSON.parse(localStorage.getItem('forge3d.state.v1')),newer);
 a.equal(ctx.loadLocal(),true);a.equal(ctx.persistLocal(),true);
});
test('service worker precaches all demonstration files and supplies offline byte ranges',async()=>{
 const handlers={},data=Uint8Array.from({length:96},(_,i)=>i);let added=[],out,network=0;
 const c=vm.createContext({URL,Response,self:{location:{origin:'http://localhost'},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:()=>{}},caches:{open:async()=>({addAll:async files=>{added=files;}}),match:async()=>new Response(data,{headers:{'Content-Type':'video/mp4'}})},fetch:()=>{network++;throw Error('offline')}});
 vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../sw.js'),'utf8'),c);
 handlers.install({waitUntil:p=>out=p});await out;
 for(const e of E.exercises)for(const file of E.videos(e.id))a.ok(added.includes('./'+file));
 const req=range=>({method:'GET',url:'http://localhost/wall-pushup.mp4',mode:'no-cors',headers:new Headers({range})});
 handlers.fetch({request:req('bytes=4-12'),respondWith:p=>out=p});let res=await out;a.equal(res.status,206);a.equal(res.headers.get('content-range'),'bytes 4-12/96');a.deepEqual([...new Uint8Array(await res.arrayBuffer())],[4,5,6,7,8,9,10,11,12]);
 handlers.fetch({request:req('bytes=1000-'),respondWith:p=>out=p});res=await out;a.equal(res.status,416);a.equal(network,0);
});
