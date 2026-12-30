'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{createForgeServer}=require('../server/app.cjs');
async function fixture(run){
 const server=createForgeServer({dbFile:':memory:'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 async function request(route,method='GET',body,session,overrides={}){
  const res=await fetch(base+route,{method,headers:{...(body!==undefined?{'content-type':'application/json',origin:base}:{}),...(session?{cookie:session.cookie,'x-forge-account':session.id}:{}),...overrides},...(body===undefined?{}:{body:JSON.stringify(body)})});
  return {status:res.status,body:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]};
 }
 async function register(name){const password='test-only-password-123',r=await request('/api/register','POST',{email:name+'@example.invalid',password});a.equal(r.status,201);return {id:r.body.user.id,cookie:r.cookie,password};}
 try{await run(request,register);}finally{await new Promise(r=>server.close(r));}
}
const arena='/api/dominion';
const scoped=new Set(['invite','revoke','visibility','remove','transfer','leave','claim','teamClaim']);
const scope=(s)=>s.family?{expectedFamily:s.family.id,expectedMembership:s.family.membershipKey,expectedRole:s.family.role,expectedDay:s.today,expectedWeek:s.week}:{};
const post=async(call,s,action,body={})=>{const current=scoped.has(action)?(await call(arena,'GET',undefined,s)).body:null;return call(arena+'/'+action,'POST',{...(current?scope(current):{}),...body},s);};
const dash=async(call,s)=>{const r=await call(arena,'GET',undefined,s);a.equal(r.status,200);return r.body;};

test('online families require an invitation, protect captain controls and reveal only opt-in group standings',()=>fixture(async(call,register)=>{
 const captain=await register('captain'),mate=await register('mate'),outsider=await register('outsider');
 a.equal((await call(arena)).status,401);
 a.equal((await post(call,captain,'create',{name:'Iron Wolves',alias:'Wolf',public:false})).status,201);
 const created=await dash(call,captain);a.equal(created.family.name,'Iron Wolves');a.equal(created.family.role,'captain');a.equal(created.standings.length,0);
 const invite=(await post(call,captain,'invite')).body.code;a.match(invite,/^[a-f0-9]{32}$/);
 a.equal((await post(call,mate,'join',{code:'0'.repeat(32),alias:'Iron'})).status,404);
 a.equal((await post(call,mate,'join',{code:invite,alias:'Iron'})).status,201);
 a.equal((await post(call,mate,'invite')).status,403);
 a.equal((await post(call,mate,'visibility',{public:true})).status,403);
 a.equal((await post(call,mate,'create',{name:'Duplicate',alias:'D',public:false})).status,409);
 a.equal((await dash(call,mate)).family.members.length,2);
 a.equal((await dash(call,outsider)).family,null);
 a.equal((await dash(call,outsider)).standings.length,0);
 a.equal((await post(call,captain,'visibility',{public:true})).status,200);
 const standings=(await dash(call,outsider)).standings;
 a.deepEqual(standings,[{name:'Iron Wolves',xp:0,members:2}]);
 const next=(await post(call,captain,'invite')).body.code;a.notEqual(next,invite);
 a.equal((await post(call,outsider,'join',{code:invite,alias:'Out'})).status,404);
 a.equal((await post(call,captain,'leave')).status,200);
 a.equal((await dash(call,mate)).family.role,'captain');
 a.equal((await dash(call,captain)).family,null);
 a.equal((await post(call,outsider,'join',{code:next,alias:'Out'})).status,404);
}));

test('server awards bounded self-reported challenge XP once per UTC day, ranks families and handles cosmetic redemptions',()=>fixture(async(call,register)=>{
 const first=await register('first'),second=await register('second');
 await post(call,first,'create',{name:'Team One',alias:'One',public:true});
 await post(call,second,'create',{name:'Team Two',alias:'Two',public:true});
 a.equal((await post(call,first,'claim',{challenge:'fake',xp:999999})).status,400);
 const workout=await post(call,first,'claim',{challenge:'workout',xp:999999});
 a.equal(workout.status,200);a.equal(workout.body.awarded,40);
 a.equal((await post(call,first,'claim',{challenge:'workout'})).status,409);
 a.equal((await post(call,first,'claim',{challenge:'checkin'})).body.awarded,10);
 a.equal((await post(call,second,'claim',{challenge:'recovery'})).body.awarded,20);
 let own=await dash(call,first);a.equal(own.wallet.xp,50);a.equal(own.wallet.balance,50);a.equal(own.family.members[0].weeklyXp,50);
 a.deepEqual(own.standings.map(x=>[x.name,x.xp]),[['Team One',50],['Team Two',20]]);
 a.equal((await post(call,second,'redeem',{reward:'ember'})).status,409);
 a.equal((await post(call,first,'redeem',{reward:'ember',cost:0})).status,200);
 a.equal((await post(call,first,'redeem',{reward:'ember'})).status,409);
 own=await dash(call,first);a.equal(own.wallet.xp,50);a.equal(own.wallet.balance,0);a.deepEqual(own.wallet.unlocks,['ember']);
 await post(call,first,'leave');await post(call,first,'create',{name:'Team Three',alias:'One',public:true});
 a.equal((await post(call,first,'claim',{challenge:'workout'})).status,409);
 a.equal((await dash(call,first)).wallet.xp,50);
}));

test('account deletion transfers captain authority and removes former member identity and reward data',()=>fixture(async(call,register)=>{
 const captain=await register('delete-captain'),mate=await register('delete-mate');
 await post(call,captain,'create',{name:'Survivors',alias:'Captain',public:true});
 const code=(await post(call,captain,'invite')).body.code;
 await post(call,mate,'join',{code,alias:'Mate'});
 await post(call,captain,'claim',{challenge:'workout'});
 a.equal((await call('/api/account','DELETE',{password:captain.password},captain)).status,200);
 const s=await dash(call,mate);a.equal(s.family.role,'captain');a.deepEqual(s.family.members.map(x=>x.alias),['Mate']);a.equal(s.standings[0].xp,0);
 a.equal((await call(arena,'GET',undefined,captain)).status,401);
}));

test('HTTP arena mutations reject account mismatch, cross-origin requests, duplicate concurrent claims and forged reward costs',()=>fixture(async(call,register)=>{
 const one=await register('concurrent-one'),two=await register('concurrent-two');
 await post(call,one,'create',{name:'Forge Crew',alias:'One',public:true});
 a.equal((await call(arena+'/claim','POST',{challenge:'workout'},one,{'x-forge-account':two.id})).status,409);
 a.equal((await call(arena+'/claim','POST',{challenge:'workout'},one,{origin:'https://other.invalid'})).status,403);
 const both=await Promise.all([post(call,one,'claim',{challenge:'workout',xp:100000}),post(call,one,'claim',{challenge:'workout',day:'2000-01-01'})]);
 a.deepEqual(both.map(x=>x.status).sort(),[200,409]);
 await post(call,one,'claim',{challenge:'checkin'});
 const redeems=await Promise.all([post(call,one,'redeem',{reward:'ember',cost:0}),post(call,one,'redeem',{reward:'ember',cost:-100})]);
 a.deepEqual(redeems.map(x=>x.status).sort(),[200,409]);
 a.equal((await post(call,two,'equip',{reward:'ember'})).status,403);
 a.equal((await post(call,one,'equip',{reward:'ember'})).status,200);
 const own=await dash(call,one);a.equal(own.wallet.xp,50);a.equal(own.wallet.balance,0);a.equal(own.wallet.title,'ember');a.equal(own.family.members[0].title,'ember');
 a.equal((await dash(call,two)).family,null);a.equal(JSON.stringify(await dash(call,two)).includes('concurrent-one'),false);
 a.equal((await post(call,one,'equip',{reward:null})).status,200);
 a.equal((await dash(call,one)).wallet.title,null);
}));

const D=require('../server/dominion.cjs'),{initDb}=require('../server/app.cjs');
const MON=Date.UTC(2026,11,28,12),DAY=86400000;
function clockFixture(fn){
 const db=initDb(':memory:');
 try{
  for(const id of ['a','b','c','d','e'])db.prepare('INSERT INTO users VALUES (?,?,?,?,?)').run(id,id+'@example.invalid','x','x',MON);
  const act=(id,cmd,b={},t=MON)=>{const current=D.dashboard(db,id,t);let memberKey=b.memberKey;if(!memberKey&&b.alias&&['remove','transfer'].includes(cmd))memberKey=current.family?.members.find(x=>x.alias===b.alias)?.membershipKey;return D.action(db,id,cmd,{...scope(current),...b,...(memberKey?{memberKey}:{})},t).body;};
  const state=(id,t=MON)=>D.dashboard(db,id,t);
  const group=(lead,member,name,t=MON)=>{act(lead,'create',{name,alias:lead.toUpperCase()+' athlete',public:true},t);const code=act(lead,'invite',{},t).code;if(member)act(member,'join',{code,alias:member.toUpperCase()+' athlete'},t);return code;};
  return fn({db,act,state,group});
 }finally{db.close();}
}
const rejected=(fn,status)=>a.throws(fn,e=>e.status===status);
test('weekly team challenges need qualifying contributions from multiple athletes; bonuses are idempotent and separate from leaderboard XP',()=>clockFixture(({act,state,group})=>{
 const code=group('a','b','Alpha');act('e','join',{code,alias:'Spectator'});
 for(let i=0;i<6;i++)act('a','claim',{challenge:'workout'},MON+i*DAY);
 let s=state('a',MON+5*DAY),team=s.team.find(c=>c.id==='strength');
 a.equal(team.progress,6);a.equal(team.athletes,1);a.equal(team.claimable,false);
 rejected(()=>act('a','teamClaim',{challenge:'strength'},MON+5*DAY),409);
 act('b','claim',{challenge:'workout'},MON+5*DAY);
 a.equal(state('a',MON+5*DAY).team.find(c=>c.id==='strength').claimable,true);
 rejected(()=>act('e','teamClaim',{challenge:'strength'},MON+5*DAY),409);
 a.equal(act('a','teamClaim',{challenge:'strength',points:999999},MON+5*DAY).awarded,50);
 a.equal(act('b','teamClaim',{challenge:'strength'},MON+5*DAY).awarded,50);
 rejected(()=>act('a','teamClaim',{challenge:'strength'},MON+5*DAY),409);
 s=state('a',MON+5*DAY);a.equal(s.wallet.xp,240);a.equal(s.wallet.teamPoints,50);a.equal(s.wallet.balance,290);a.equal(s.standings[0].xp,280);
 a.equal(s.team.find(c=>c.id==='strength').earned,true);
 act('a','redeem',{reward:'vanguard',cost:0},MON+5*DAY);act('a','equip',{reward:'vanguard'},MON+5*DAY);
 a.equal(state('a',MON+5*DAY).wallet.balance,140);a.equal(state('b',MON+5*DAY).family.members.find(m=>m.alias==='A athlete').title,'vanguard');
}));
test('UTC month and week rollovers, cross-family bonus replay and membership transfers do not move historical scores',()=>clockFixture(({act,state,group})=>{
 group('a','b','Alpha');const beta=group('c','d','Beta');
 for(let i=0;i<3;i++){for(const user of ['a','b','c','d'])act(user,'claim',{challenge:'workout'},MON+i*DAY);}
 a.equal(act('a','teamClaim',{challenge:'strength'},MON+2*DAY).awarded,50);
 act('a','leave',{},MON+3*DAY);act('a','join',{code:beta,alias:'A athlete'},MON+3*DAY);act('a','claim',{challenge:'workout'},MON+3*DAY);
 rejected(()=>act('a','teamClaim',{challenge:'strength'},MON+3*DAY),409);
 let x=state('a',MON+3*DAY);a.equal(x.wallet.teamPoints,50);a.equal(x.boards.weekly.find(r=>r.name==='Alpha').xp,240);a.equal(x.boards.weekly.find(r=>r.name==='Beta').xp,280);
 a.equal(x.boards.season.find(r=>r.name==='Beta').xp,280);
 const jan1=Date.UTC(2027,0,1,0);x=state('a',jan1);a.equal(x.season,'2027-01-01');a.equal(x.boards.season.find(r=>r.name==='Beta').xp,0);a.equal(x.boards.weekly.find(r=>r.name==='Beta').xp,280);
 const nextWeek=Date.UTC(2027,0,4,0);x=state('a',nextWeek);a.equal(x.week,'2027-01-04');a.equal(x.boards.weekly.find(r=>r.name==='Beta').xp,0);a.equal(x.boards.lifetime.find(r=>r.name==='Beta').xp,280);a.equal(x.team.find(r=>r.id==='strength').earned,false);
 rejected(()=>act('a','teamClaim',{challenge:'strength'},nextWeek),409);
 a.equal(act('a','claim',{challenge:'workout'},nextWeek).awarded,40);
}));
test('captains can revoke expiring invites, remove members and transfer authority, with no cross-family moderation',()=>clockFixture(({act,state,group})=>{
 const invite=group('a','b','Alpha');group('c','d','Beta');
 rejected(()=>act('a','remove',{alias:'D athlete'}),404);
 rejected(()=>act('b','remove',{alias:'A athlete'}),403);
 rejected(()=>act('e','join',{code:invite,alias:'E athlete'},MON+7*DAY),404);
 const next=act('a','invite',{},MON+7*DAY).code;act('a','revoke',{},MON+7*DAY);
 rejected(()=>act('e','join',{code:next,alias:'E athlete'},MON+7*DAY),404);
 const third=act('a','invite',{},MON+7*DAY).code;act('e','join',{code:third,alias:'E athlete'},MON+7*DAY);
 act('a','remove',{alias:'E athlete'},MON+7*DAY);a.equal(state('e',MON+7*DAY).family,null);rejected(()=>act('e','join',{code:third,alias:'E athlete'},MON+7*DAY),404);
 act('a','transfer',{alias:'B athlete'},MON+7*DAY);a.equal(state('b',MON+7*DAY).family.role,'captain');a.equal(state('a',MON+7*DAY).family.role,'member');rejected(()=>act('a','invite',{},MON+7*DAY),403);
}));
test('account deletion clears team reward ledger, equipped title, and contributions while transferring captaincy',()=>clockFixture(({db,act,state,group})=>{
 group('a','b','Alpha');
 for(let i=0;i<3;i++)for(const id of ['a','b'])act(id,'claim',{challenge:'workout'},MON+i*DAY);
 act('a','teamClaim',{challenge:'strength'},MON+2*DAY);act('a','redeem',{reward:'ember'},MON+2*DAY);act('a','equip',{reward:'ember'},MON+2*DAY);
 D.deleteAccount(db,'a');
 for(const table of ['dominion_claims','dominion_team_awards','dominion_unlocks','dominion_titles','dominion_members'])a.equal(db.prepare('SELECT COUNT(*) n FROM '+table+' WHERE user_id=?').get('a').n,0);
 a.equal(state('b',MON+2*DAY).family.role,'captain');a.equal(state('b',MON+2*DAY).standings[0].xp,120);
}));
test('persistent SQLite survives restart and schema initialization preserves existing encrypted backup bytes and account rows',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'forge-dominion-')),file=path.join(dir,'arena.sqlite');let db;
 try{
  db=initDb(file);db.prepare('INSERT INTO users VALUES (?,?,?,?,?)').run('fixture','fixture@example.invalid','salt','credential',MON);
  const envelope=JSON.stringify({version:2,salt:'fixture',iv:'fixture',ciphertext:'unchanged'});
  db.prepare('INSERT INTO backups VALUES (?,?,?,?)').run('fixture',2,envelope,MON);
  D.action(db,'fixture','create',{name:'Persistent',alias:'Fixture',public:false},MON);
  D.action(db,'fixture','claim',{...scope(D.dashboard(db,'fixture',MON)),challenge:'workout'},MON);
  db.close();db=null;db=initDb(file);const s=D.dashboard(db,'fixture',MON);
  a.equal(s.family.name,'Persistent');a.equal(s.wallet.xp,40);a.equal(s.standings.length,0);
  a.deepEqual({...db.prepare('SELECT revision,envelope FROM backups WHERE user_id=?').get('fixture')},{revision:2,envelope});
  db.close();db=null;
 }finally{db?.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('migration revokes old unexpiring prototype invitations without deleting families',()=>{
 const {DatabaseSync}=require('node:sqlite'),db=new DatabaseSync(':memory:');try{
  db.exec("CREATE TABLE users(id TEXT PRIMARY KEY); CREATE TABLE dominion_families(id TEXT PRIMARY KEY,name TEXT NOT NULL,visible INTEGER NOT NULL,invite_hash TEXT UNIQUE,created INTEGER NOT NULL); INSERT INTO dominion_families VALUES('legacy','Old Family',0,'old_hash',0)");
  D.initDominion(db);D.initDominion(db);
  const legacy=db.prepare('SELECT * FROM dominion_families').get();a.equal(legacy.name,'Old Family');a.equal(legacy.invite_expires,null);
 }finally{db.close();}
});
test('stale family context, role, same-family rejoin and reused alias cannot mutate another membership',()=>clockFixture(({db,act,state,group})=>{
 const first=group('a','b','Alpha'),beta=group('c','d','Beta');
 const before=state('a'),oldMate=before.family.members.find(m=>m.alias==='B athlete').membershipKey;
 act('b','leave');act('e','join',{code:first,alias:'B athlete'});
 rejected(()=>D.action(db,'a','remove',{...scope(before),memberKey:oldMate},MON),404);
 a.equal(state('e').family.name,'Alpha');
 // A leaves and creates a new family: stale destructive controls must not act on it.
 act('a','leave');act('a','create',{name:'New private family',alias:'A athlete',public:false});
 for(const [cmd,payload] of [['leave',{}],['invite',{}],['visibility',{public:true}],['claim',{challenge:'workout'}]])rejected(()=>D.action(db,'a',cmd,{...scope(before),...payload},MON),409);
 a.equal(state('a').family.public,false);a.equal(state('a').wallet.xp,0);
 // Current membership is valid; old membership generation remains invalid even rejoining same family.
 act('a','leave');act('a','join',{code:beta,alias:'A athlete'});const old=state('a');act('a','leave');act('a','join',{code:beta,alias:'A athlete'});
 a.notEqual(state('a').family.membershipKey,old.family.membershipKey);
 rejected(()=>D.action(db,'a','leave',scope(old),MON),409);
 // Stale role context must fail after captaincy changes.
 const stale=state('c');act('c','transfer',{alias:'D athlete'});
 rejected(()=>D.action(db,'c','leave',scope(stale),MON),409);
}));
test('delayed or replayed prior-day and prior-week claim requests do not award new-period credit',()=>clockFixture(({db,act,state,group})=>{
 group('a','b','Alpha');
 const yesterday=state('a');const req={...scope(yesterday),challenge:'workout'};
 a.equal(D.action(db,'a','claim',req,MON).body.awarded,40);
 rejected(()=>D.action(db,'a','claim',req,MON+DAY),409);
 a.equal(state('a',MON+DAY).wallet.xp,40);
 for(let i=1;i<4;i++){act('a','claim',{challenge:'workout'},MON+i*DAY);act('b','claim',{challenge:'workout'},MON+i*DAY);}
 const lastWeek=state('a',MON+3*DAY),bonus={...scope(lastWeek),challenge:'strength'};
 a.equal(D.action(db,'a','teamClaim',bonus,MON+3*DAY).body.awarded,50);
 for(let i=7;i<10;i++){act('a','claim',{challenge:'workout'},MON+i*DAY);act('b','claim',{challenge:'workout'},MON+i*DAY);}
 rejected(()=>D.action(db,'a','teamClaim',bonus,MON+9*DAY),409);
 a.equal(state('a',MON+9*DAY).wallet.teamPoints,50);
 a.equal(act('a','teamClaim',{challenge:'strength'},MON+9*DAY).awarded,50);
}));
test('arena UI ignores a stale in-flight dashboard after a cross-tab authentication change',async()=>{
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 const eventHandlers={},renders=[];let release;const delayed=new Promise(resolve=>{release=resolve});let sessionCalls=0,arenaCalls=0;
 const host={set innerHTML(v){renders.push(v)},get innerHTML(){return renders.at(-1)},querySelector:()=>null,querySelectorAll:()=>[],contains:()=>false,addEventListener:()=>{}};
 const reply=v=>({ok:true,headers:{get:()=> 'application/json'},json:async()=>v});
 const valid={today:'2026-12-30',week:'2026-12-28',weekEnd:'2027-01-04',family:null,boards:{weekly:[],season:[],lifetime:[]},wallet:{xp:0,teamPoints:0,balance:0,title:null},challenges:[],team:[],rewards:[]};
 const ctx=vm.createContext({document:{getElementById:()=>host,addEventListener:()=>{},hidden:false},window:{addEventListener:(k,fn)=>eventHandlers[k]=fn},location:{hash:'#arena'},esc:s=>String(s??''),setInterval:()=>{},
  fetch:async p=>p.endsWith('/session')?reply({available:true,user:++sessionCalls===1?{id:'old-account'}:null}):(arenaCalls++,await delayed)});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dominion.js'),'utf8'),ctx);
 const wait=()=>new Promise(r=>setImmediate(r));await wait();a.equal(arenaCalls,1);
 eventHandlers.storage({key:'forge.account-change.v1'});
 release(reply({...valid,family:{name:'SECRET PRIVATE FAMILY',membershipKey:'old-key',role:'captain',alias:'Old athlete',members:[]}}));await wait();await wait();
 a.equal(sessionCalls,2);a.ok(renders.every(markup=>!markup.includes('SECRET PRIVATE FAMILY')));a.match(host.innerHTML,/Account &amp; sign in/);
});
test('combined release serves new Arena assets, upstream follow-along clips and legacy TRAIN clips while denying private paths',async()=>{
 const server=createForgeServer({staticOnly:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{
  for(const path of ['/dominion.js?v=1','/dominion.css?v=1','/calisthenics.js?v=6','/train-engine.js?v=1'])a.equal((await fetch(base+path)).status,200);
  for(const path of ['/wall-pushup-real.mp4','/wall-pushup.mp4']){const r=await fetch(base+path,{headers:{Range:'bytes=0-31'}});a.equal(r.status,206);a.equal((await r.arrayBuffer()).byteLength,32);}
  for(const path of ['/server/dominion.cjs','/.forge-data/accounts.sqlite','/api/dominion'])a.equal((await fetch(base+path)).status,404);
 }finally{await new Promise(r=>server.close(r));}
});
