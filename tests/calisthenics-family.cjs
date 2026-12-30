'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'),{webcrypto}=require('node:crypto');
const E=require('../calisthenics-engine.js'),F=require('../family-engine.js');
const sessionDate=new Date(2026,11,30,12), stamp=+sessionDate;
const step=(name,sets=1,target,rest=30)=>{const e=E.exercises.find(x=>x.name===name);return E.step(e.id,sets,target??e.target,rest);};
const active={id:'test-session-001',name:'Timed test',startedAt:stamp-10000,items:[step('Easy marching'),step('Controlled step jacks'),step('Calf stretch')],records:[]};
const record=(index,set,value)=>({index,set,value,effort:'ideal',ts:stamp-5000});
test('every demo video maps to a real catalog exercise and an existing file',()=>{
  const root=require('node:path').join(__dirname,'..');
  for(const e of E.exercises){for(const f of E.videos(e.id)){assert.ok(fs.existsSync(require('node:path').join(root,f)),'missing '+f);}}
  const ids=new Set(E.exercises.map(e=>e.id));
  assert.ok(E.videos('cali-push-up').length>=1);
  assert.deepEqual(E.videos('no-such-exercise'),[]);
  assert.ok(ids.has('cali-push-up'));
});
test('120 entries have unique IDs and 57 valid editable routines',()=>{
 assert.equal(E.exercises.length,120);assert.equal(new Set(E.exercises.map(e=>e.id)).size,120);assert.equal(E.programs.length,57);
 assert.ok(E.programs.every(E.validRoutine));
});
test('generator respects equipment, difficulty, injuries, exclusions, and time budget',()=>{
 const opts={level:0,focus:'full',duration:15,equipment:['floor'],inj:['wrist'],exclude:['quads']};
 const r=E.generate(opts);
 assert.ok(r.items.length);assert.ok(r.items.every(s=>E.allowed(E.byId(s.id),opts)));assert.ok(E.minutes(r.items)<=15);
 assert.ok(r.items.every(s=>E.byId(s.id).equipment==='floor'));
});
test('timed, warm-up, and mobility groups can each be generated',()=>{
 for(const focus of ['interval','warmup','mobility']){
  const r=E.generate({level:0,focus,duration:10,equipment:['floor']});
  assert.ok(r.items.length);assert.ok(r.items.every(s=>E.byId(s.id).category===focus&&E.byId(s.id).mode!=='reps'));
 }
});
test('guided sets advance sequentially and partial completion is explicitly recorded',()=>{
 const a=structuredClone(active);assert.equal(E.nextSet(a).index,0);
 a.records.push(record(0,0,23));assert.equal(E.nextSet(a).index,1);
 const rec=E.session(a,'home',stamp);assert.equal(rec.complete,false);assert.equal(rec.completedSets,1);
 a.records.push(record(1,0,18),record(2,0,20));assert.equal(E.nextSet(a),null);assert.equal(E.session(a,'home',stamp).complete,true);
});
test('warm-ups and stretches are non-working rows with seconds preserved; interval work earns a set',()=>{
 const a=structuredClone(active);a.records=[record(0,0,23),record(1,0,18),record(2,0,20)];
 const s=E.session(a,'home',stamp);assert.deepEqual(s.items.map(i=>i.rows[0].type),['warm','work','warm']);
 assert.deepEqual(s.items.map(i=>i.rows[0].seconds),[23,18,20]);
 const st=E.stats([s,s]);assert.equal(st.count,1);assert.equal(st.sets,1);assert.equal(st.seconds,18);assert.equal(st.warmSeconds,23);assert.equal(st.mobilitySeconds,20);
 const f=F.counts([s,s],sessionDate);assert.equal(f.total,1);assert.equal(f.weekly,1);assert.equal(f.visits,1);
});
test('saved active data rejects duplicate sets and invalid numbers',()=>{
 const d=E.defaults();d.active=structuredClone(active);assert.equal(E.validData(d),true);d.active.records=[record(0,0,10),record(0,0,10)];assert.equal(E.validData(d),false);
 d.active.records=[record(0,0,9999)];assert.equal(E.validData(d),false);
});
const family=F.create('Test family','Founder',{familyId:'team-test-001',memberId:'member-001'});
const member=F.join(F.invite(family),'Second', 'member-002');
const data=(()=>{let a=structuredClone(active);a.records=[record(1,0,15)];return E.session(a,'home',stamp);})();
test('family invitations, local logs, portable scorecards, and leaderboard totals',()=>{
 assert.ok(F.validFamily(family));assert.equal(member.familyId,family.familyId);
 const c=F.card(member,[data],sessionDate);const imported=F.importCard(family,JSON.stringify(c),sessionDate);const board=F.leaderboard(imported,[data],'weekly',sessionDate);
 assert.equal(board.length,2);assert.equal(board.reduce((n,r)=>n+r.score,0),20);assert.ok(F.familyRewards(board)[0].earned);
 assert.throws(()=>F.importCard(imported,JSON.stringify(c),sessionDate),/newer/);
 assert.throws(()=>F.importCard(family,JSON.stringify({...c,familyId:'wrong-family'}),sessionDate),/invalid/);
 assert.throws(()=>F.importCard(family,JSON.stringify({...c,weekly:100}),sessionDate),/invalid/);
});
test('stale weekly contribution does not inflate present week; lifetime preserved',()=>{
 const c=F.card(member,[data],sessionDate), imported=F.importCard(family,JSON.stringify(c),sessionDate);
 const next=new Date(2027,0,7,12);assert.equal(F.leaderboard(imported,[],'weekly',next)[0].score,0);assert.equal(F.leaderboard(imported,[],'lifetime',next)[0].score,10);
});
test('new profile data survives existing AES-GCM and plaintext backup format',async()=>{
 const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8'),code=html.match(/<script id="backup-engine">([\s\S]*?)<\/script>/)[1];
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
 const c=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,btoa,atob,CaliEngine:E,ForgeFamily:F});vm.runInContext(code,c);
 const cali=E.defaults();cali.active=structuredClone(active);
 const state={profile:{calisthenics:cali,forgeFamily:family},plan:null,sessions:[data],active:null};
 storage.setItem('forge3d.state.v1',JSON.stringify(state));
 const backup=c.forgeBackup(storage),encrypted=await c.forgeEncrypt(backup,'fixture-password-new'),decoded=await c.forgeDecrypt(encrypted,'fixture-password-new');
 storage.removeItem('forge3d.state.v1');c.forgeRestore(storage,decoded);assert.deepEqual(JSON.parse(storage.getItem('forge3d.state.v1')),state);
 const corrupt=structuredClone(state);corrupt.profile.calisthenics.active.records=[record(0,0,999)];
 assert.throws(()=>c.forgeRestore(storage,{version:1,data:{'forge3d.state.v1':JSON.stringify(corrupt)}}));
 assert.deepEqual(JSON.parse(storage.getItem('forge3d.state.v1')),state);
});

test('start-program planner fills valid dated workouts with rising targets across weeks',()=>{
  const w1=E.plan({goal:'strength',level:0,days:3,weeks:1,start:'2027-01-04',equipment:['floor'],duration:30});
  const w4=E.plan({goal:'strength',level:0,days:3,weeks:4,start:'2027-01-04',equipment:['floor'],duration:30});
  assert.equal(w1.length,3);assert.equal(w4.length,12);
  assert.ok(w4.every(E.validRoutine));
  assert.equal(new Set(w4.map(x=>x.id)).size,12);
  assert.deepEqual(w1.map(x=>x.date),['2027-01-04','2027-01-06','2027-01-08']);
  assert.throws(()=>E.plan({goal:'nope',level:0,days:3,weeks:1,start:'2027-01-04',equipment:['floor']}));
  assert.throws(()=>E.plan({goal:'strength',level:0,days:3,weeks:3,start:'2027-01-04',equipment:['floor']}));
});
