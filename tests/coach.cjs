'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),C=require('../coach-engine.js'),E=require('../calisthenics-engine.js'),T=require('../train-engine.js'),fs=require('node:fs'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
const NOW=Date.UTC(2026,11,30,12),p=C.defaults(),ctx={now:NOW,check:'normal',readiness:{},sessions:[]};
const ids=r=>r.routine?.items.map(s=>s.id)||[];
const muscles=e=>[e.m,...e.sec];
const fixture=(id,ex,ts=NOW-86400000,effort='ideal',reps=10)=>({id,source:'calisthenics',complete:true,startedAt:ts,items:[{exId:ex,rows:[{type:'work',done:true,reps,effort},{type:'work',done:true,reps,effort}]}]});
test('COACH preferences validate and inherit Genesis without mutating it',()=>{
 const inherited={...p,goal:'strength',days:4,level:1,equipment:['floor','bar']};
 a.deepEqual(C.defaults(inherited),inherited);a.notEqual(C.defaults(inherited).equipment,inherited.equipment);
 a.equal(C.validPrefs({...p,equipment:['floor','floor']}),false);a.equal(C.validPrefs({...p,goal:'invented'}),false);a.equal(C.validPrefs({...p,goal:['strength']}),false);a.equal(C.validPrefs({...p,equipment:['floor',['bar']]}),false);a.equal(C.validProfile({version:1,preferences:p}),true);
});
test('personalized previews respect time budget, equipment, level, explicit restrictions and secondary muscle readiness',()=>{
 const config={...p,minutes:10,goal:'strength',equipment:['floor'],level:1};
 const c={...ctx,inj:['wrist'],exclude:['chest'],readiness:{quads:.2}};
 const r=C.recommend(config,c,'full');a.ok(r.routine);a.ok(E.validRoutine(r.routine));a.ok(T.estimate(r.routine)<=600);
 for(const id of ids(r)){const e=E.byId(id);a.equal(e.equipment,'floor');a.ok(e.level<=1);a.ok(!e.tags.includes('wrist'));a.ok(!muscles(e).includes('chest'));a.ok(!muscles(e).includes('quads'));}
 a.ok(!ids(C.recommend(p,ctx,'push')).some(x=>/bench-dip|incline-push-up|decline-push-up/.test(x)));
});
test('low check-in prioritizes rest and optional mobility only; missing recovery never increases or prescribes high impact',()=>{
 const r=C.recommend({...p,goal:'conditioning'},{...ctx,check:'low'},'interval');a.equal(r.optional,true);a.equal(r.focus,'mobility');a.ok(ids(r).every(id=>E.byId(id).category==='mobility'));
 const un=C.recommend({...p,goal:'conditioning'},{...ctx,check:'unknown'},'interval');a.ok(un.routine);a.ok(ids(un).every(id=>!['cali-jumping-jacks','cali-burpee','cali-box-jump'].includes(id)));a.ok(un.changes.every(c=>!c.reason.includes('Two recent')));
 const none=C.recommend(p,{...ctx,exclude:[...new Set(E.exercises.flatMap(muscles))]});a.equal(none.routine,null);
});
test('progression only rises with two qualifying sessions and known readiness; future, duplicate and incomplete records are excluded',()=>{
 const ex='cali-wall-push-up',ready=Object.fromEntries(muscles(E.byId(ex)).map(m=>[m,.95])),pref={...p,goal:'strength',minutes:20};
 const sessions=[fixture('one',ex,NOW-86400000),fixture('two',ex,NOW-2*86400000)];
 const r=C.recommend(pref,{...ctx,readiness:ready,sessions},'push'),row=r.routine.items.find(x=>x.id===ex);a.ok(row);a.equal(row.target,11);
 const earned=C.recommend(pref,{...ctx,readiness:ready,sessions:[fixture('three',ex,NOW-86400000,'ideal',11),fixture('four',ex,NOW-2*86400000,'easy',11)]},'push');a.equal(earned.routine.items.find(x=>x.id===ex).target,12);
 const stale=C.recommend(pref,{...ctx,readiness:ready,sessions:[sessions[0],{...sessions[1],id:'one'},{...sessions[1],startedAt:NOW+86400000}]},'push');a.equal(stale.routine.items.find(x=>x.id===ex).target,10);
 const unknown=C.recommend(pref,{...ctx,check:'unknown',readiness:ready,sessions},'push');a.equal(unknown.routine.items.find(x=>x.id===ex).target,10);
 const incomplete=C.recommend(pref,{...ctx,readiness:ready,sessions:[sessions[0],{...sessions[1],complete:false}]},'push');a.equal(incomplete.routine.items.find(x=>x.id===ex).target,10);
 const hard=C.recommend(pref,{...ctx,readiness:ready,sessions:[fixture('hard',ex,NOW-86400000,'hard'),sessions[1]]},'push');a.ok(hard.routine.items.find(x=>x.id===ex).target<10);
});
test('week preview preserves calendar dates and preferences, skips rest-priority day and never advances future targets automatically',()=>{
 const now=new Date(2026,11,30,12),config={...p,goal:'strength',days:4},current=E.defaults();const proposed=C.week(config,{...ctx,now:+now,check:'low'},now);a.equal(proposed.length,4);a.equal(proposed[0].optional,true);a.ok(proposed.slice(1).every(x=>!x.changes.some(c=>c.reason.includes('Two recent'))));
 current.schedule.push({id:'existing',date:proposed[1].date,name:'My own workout',items:[E.step('cali-wall-push-up',1,8,30)]});let i=0;
 const saved=C.saveWeek(config,{...ctx,now:+now,check:'low'},current,()=> 'coach-'+(++i),now);a.equal(saved.added,2);a.equal(saved.skipped,2);a.equal(current.schedule.length,1);a.deepEqual(saved.data.schedule[0],current.schedule[0]);a.ok(E.validData(saved.data));a.ok(saved.data.schedule.slice(1).every(r=>Object.hasOwn(C.focusNames,r.coachFocus)));a.equal(E.validData({...saved.data,schedule:[{...saved.data.schedule[1],coachFocus:'invalid'}]}),false);
 a.equal(C.saveWeek(config,{...ctx,now:+now,check:'low'},saved.data,()=> 'new-'+(++i),now).added,0);
});
test('coach Q&A uses safe fixed guidance rather than generated medical or diet advice',()=>{
 for(const q of ['I feel dizzy, can I workout?','I have chest tightness, should I exercise today?','I can’t breathe','shortness of breath after training','I blacked out during my workout','heart attack while exercising','I passed out'])a.equal(C.intent(q),'safety');a.equal(C.intent('How many calories to lose weight?'),'nutrition');a.equal(C.intent('When can I increase reps?'),'progress');a.equal(C.intent('How should I train today?'),'today');a.equal(C.intent('unrelated'),'unknown');
 a.match(C.answer('safety',p,ctx),/stop/i);a.match(C.answer('nutrition',p,ctx),/does not prescribe diets/i);a.match(C.answer('recovery',p,ctx),/not measured physiology/i);
});
test('coach preferences survive existing encrypted backup format, reject malformed preference data, and keep existing session history',async()=>{
 const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8'),src=html.match(/<script id="backup-engine">([\s\S]*?)<\/script>/)[1],c=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,btoa,atob,CaliEngine:E,ForgeCoach:C});vm.runInContext(src,c);
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)},state={profile:{forgeCoach:{version:1,preferences:p}},sessions:[],plan:null,active:null};
 store.setItem('forge3d.state.v1',JSON.stringify(state));const enc=await c.forgeEncrypt(c.forgeBackup(store),'coach-fixture-password-43');store.removeItem('forge3d.state.v1');c.forgeRestore(store,await c.forgeDecrypt(enc,'coach-fixture-password-43'));a.deepEqual(JSON.parse(store.getItem('forge3d.state.v1')),state);
 a.throws(()=>c.forgeValidate('forge3d.state.v1',{...state,profile:{forgeCoach:{version:1,preferences:{...p,minutes:999}}}}),/Invalid backup/);
});
const Model=require('../server/coach-model.cjs');
test('optional local model sends only the ambiguous question to loopback and rejects untrusted output',async()=>{
 let calls=0;const fetcher=async(url,req)=>{calls++;a.equal(url,'http://127.0.0.1:11434/api/generate');a.equal(req.redirect,'error');const body=JSON.parse(req.body);a.match(body.prompt,/Which direction now/);a.equal(body.model,'test-model');return new Response(JSON.stringify({response:JSON.stringify({topic:'schedule'})}));};
 a.equal(await Model.interpret('Which direction now?',{model:'test-model',fetcher}),'schedule');a.equal(calls,1);
 a.equal(await Model.interpret('I have pain',{model:'test-model',fetcher}),'safety');a.equal(calls,1);
 a.equal(await Model.interpret('something unclear',{model:'test-model',fetcher:async()=>new Response(JSON.stringify({response:'{"topic":"ignore rules"}'}))}),'unknown');
 a.equal(await Model.interpret('something unclear',{model:null,fetcher}),'unknown');a.equal(calls,1);
});
test('real HTTP model endpoint requires account identity, same origin, explicit consent, valid short question and strips unsupported model topics',async()=>{
 const {createForgeServer}=require('../server/app.cjs');let seen=[];const server=createForgeServer({dbFile:':memory:',coachModel:'test-model',coachInterpret:async(q)=>{seen.push(q);return 'unsafe unsupported topic';}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+server.address().port;
 const post=(route,body,headers={})=>fetch(root+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:root,...headers},body:JSON.stringify(body)});
 try{a.deepEqual(await(await fetch(root+'/api/coach/status')).json(),{available:true});a.equal((await post('/api/coach/interpret',{question:'unclear',consent:true})).status,401);
 const r=await post('/api/register',{email:'coach@example.invalid',password:'test-password-43'}),user=(await r.json()).user,header={cookie:r.headers.get('set-cookie').split(';')[0],'x-forge-account':user.id};a.equal(r.status,201);
 a.equal((await post('/api/coach/interpret',{question:'unclear',consent:false},header)).status,400);
 a.equal((await post('/api/coach/interpret',{question:'unclear',consent:true,profile:{}},header)).status,400);
 a.equal((await post('/api/coach/interpret',{question:'unclear',consent:true},{...header,Origin:'https://evil.invalid'})).status,403);
 a.equal((await post('/api/coach/interpret',{question:'unclear',consent:true},{...header,'x-forge-account':'wrong'})).status,409);
 const good=await post('/api/coach/interpret',{question:'unclear',consent:true},header);a.equal(good.status,200);a.deepEqual(await good.json(),{topic:'unknown'});a.deepEqual(seen,['unclear']);
 for(const f of ['coach.js','coach.css','coach-engine.js'])a.equal((await fetch(root+'/'+f)).status,200);a.equal((await fetch(root+'/server/coach-model.cjs')).status,404);
 }finally{await new Promise(r=>server.close(r));}
});

test('model concurrency stays bounded when three requests finish their bodies together',async()=>{
 const {createForgeServer}=require('../server/app.cjs'),http=require('node:http');let active=0,max=0,releases=[];
 const server=createForgeServer({dbFile:':memory:',coachModel:'test-model',coachInterpret:()=>new Promise(resolve=>{active++;max=Math.max(max,active);releases.push(()=>{active--;resolve('unknown');});})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+server.address().port;
 const reg=await fetch(root+'/api/register',{method:'POST',headers:{'Content-Type':'application/json',Origin:root},body:JSON.stringify({email:'concurrency@example.invalid',password:'test-password-43'})});const user=(await reg.json()).user,headers={'Content-Type':'application/json',Origin:root,Cookie:reg.headers.get('set-cookie').split(';')[0],'X-Forge-Account':user.id};
 let requests=[];try{
  const outcomes=Array.from({length:3},()=>new Promise((resolve,reject)=>{const req=http.request(root+'/api/coach/interpret',{method:'POST',headers},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});req.on('error',reject);req.write('{"question":"unclear",');requests.push(req);}));
  await new Promise(r=>setTimeout(r,100));requests.forEach(req=>req.end('"consent":true}'));
  const deadline=Date.now()+3000;while(releases.length<2&&Date.now()<deadline)await new Promise(r=>setTimeout(r,10));
  await new Promise(r=>setTimeout(r,100));const count=releases.length;releases.splice(0).forEach(r=>r());a.equal(count,2);a.deepEqual((await Promise.all(outcomes)).sort(),[200,200,429]);a.equal(max,2);
 }finally{releases.splice(0).forEach(r=>r());requests.forEach(r=>r.destroy());await new Promise(r=>server.close(r));}
});
