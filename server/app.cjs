'use strict';
// Optional single-origin account service. Local-first static app remains usable without this service.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{promisify}=require('node:util'),{DatabaseSync}=require('node:sqlite');
const Dominion=require('./dominion.cjs'),CoachModel=require('./coach-model.cjs');
const scrypt=promisify(crypto.scrypt),ROOT=path.resolve(__dirname,'..'),SESSION_TTL=7*86400000;
const TYPES={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.mp4':'video/mp4'};
const STATIC=new Set(['index.html','coach-engine.js','coach.js','coach.css','dominion.js','dominion.css','train-engine.js','train.js','train.css','welcome.html','welcome.css','welcome.js','forge.css','genesis.css','genesis.js','genesis-engine.js','account.js','anatomy.js','ux-engine.js','calisthenics-engine.js','calisthenics.js','calisthenics.css','family-engine.js','family.js','cockpit.js','sw.js','manifest.webmanifest','icon.svg','territory-depin.html','legacy/ux-overhaul/index.html']);
const cali=require('../calisthenics-engine.js');for(const e of cali.exercises)for(const f of cali.videos(e.id))STATIC.add(f);
// Keep the legacy schematic clips and supplied follow-along footage reachable, without exposing arbitrary root media.
for(const f of ["archer-pushup-real.mp4","archer-pushup.mp4","arms-real.mp4","arms.mp4","assisted-dip-real.mp4","assisted-dip.mp4","assisted-pullup-real.mp4","assisted-pullup.mp4","bench-dip-real.mp4","bench-dip.mp4","bodyweight-squat-real.mp4","bodyweight-squat.mp4","boxjump-real.mp4","boxjump.mp4","burpee-real.mp4","burpee.mp4","calf-real.mp4","calf-stretch.mp4","calf.mp4","chinup-real.mp4","chinup.mp4","climbers-real.mp4","climbers.mp4","close-grip-pushup-real.mp4","close-grip-pushup.mp4","couple-lunges-real.mp4","couple-lunges.mp4","decline-pushup-real.mp4","decline-pushup.mp4","diamond-pushup-real.mp4","diamond-pushup.mp4","easy-marching.mp4","forearm-plank.mp4","glute-bridge-real.mp4","glute-bridge.mp4","glute-kickback-real.mp4","glute-kickback.mp4","highknees-real.mp4","highknees.mp4","hindu-pushup-real.mp4","hindu-pushup.mp4","hip-hinge.mp4","incline-pushup-real.mp4","incline-pushup.mp4","inverted-row-real.mp4","inverted-row.mp4","jumping-jacks.mp4","jumpsquat-real.mp4","jumpsquat.mp4","knee-pushup-real.mp4","knee-pushup.mp4","lunges-real.mp4","lunges.mp4","man-burpee-real.mp4","man-burpee.mp4","man-pushup-real.mp4","man-pushup-v2-real.mp4","man-pushup-v2.mp4","man-pushup.mp4","man-skater-real.mp4","man-skater.mp4","negative-pullup-real.mp4","negative-pullup.mp4","nordic-hamstring-real.mp4","nordic-hamstring.mp4","parallel-bar-dip-real.mp4","parallel-bar-dip.mp4","parallel-bar-support-real.mp4","parallel-bar-support.mp4","pike-pushup-real.mp4","pike-pushup.mp4","pistol-progression-real.mp4","pistol-progression.mp4","plank-jacks.mp4","plank-real.mp4","plank.mp4","prone-lat-sweep-real.mp4","prone-lat-sweep.mp4","prone-reverse-fly-real.mp4","prone-reverse-fly.mp4","prone-y-raise-real.mp4","prone-y-raise.mp4","pullup-real.mp4","pullup.mp4","pushup-real.mp4","pushup.mp4","ring-pushup-real.mp4","ring-pushup.mp4","ring-row-real.mp4","ring-row.mp4","side-lunge-real.mp4","side-lunge.mp4","single-leg-bridge-real.mp4","single-leg-bridge.mp4","single-leg-heel-raise-real.mp4","single-leg-heel-raise.mp4","skater-real.mp4","skater.mp4","split-squat-real.mp4","split-squat.mp4","step-jacks.mp4","step-up-real.mp4","step-up.mp4","supported-hang-real.mp4","supported-hang.mp4","supported-scapular-pull-real.mp4","supported-scapular-pull.mp4","timed-squat.mp4","wall-pushup-real.mp4","wall-pushup.mp4","wall-sit-real.mp4","wall-sit.mp4","woman-climbers-real.mp4","woman-climbers.mp4","woman-highknees-real.mp4","woman-highknees-v2-real.mp4","woman-highknees-v2.mp4","woman-highknees.mp4","woman-jumpsquat-real.mp4","woman-jumpsquat-v2-real.mp4","woman-jumpsquat-v2.mp4","woman-jumpsquat.mp4"])STATIC.add(f);
const TIERS=new Set(['free','pro','elite','athlete','trainer','gym']);
const EVENTS=new Set(['landing_view','membership_click','assessment_start','assessment_complete','first_workout_start','plan_interest','account_created']);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const validEmail=v=>typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const validPassword=v=>typeof v==='string'&&v.length>=12&&v.length<=128;
const secret=async(p,s)=>Buffer.from(await scrypt(p,s,64,{N:16384,r:8,p:1,maxmem:64*1024*1024})).toString('hex');
const token=()=>crypto.randomBytes(32).toString('hex');
const base64=(v,bytes)=>typeof v==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(v)&&Buffer.from(v,'base64').length===bytes&&Buffer.from(v,'base64').toString('base64')===v;
function encryptedEnvelope(v){return v&&v.version===2&&base64(v.salt,16)&&base64(v.iv,12)&&typeof v.ciphertext==='string'&&v.ciphertext.length<=16000000&&v.ciphertext.length>=24&&v.ciphertext.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(v.ciphertext)&&Buffer.from(v.ciphertext,'base64').toString('base64')===v.ciphertext;}
function initDb(file){
 if(file!==':memory:'){const dir=path.dirname(file);fs.mkdirSync(dir,{recursive:true,mode:0o700});if(!fs.existsSync(file))fs.closeSync(fs.openSync(file,'wx',0o600));}
 const db=new DatabaseSync(file);db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,salt TEXT NOT NULL,credential TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS backups(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,revision INTEGER NOT NULL,envelope TEXT NOT NULL,updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS interests(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,tier TEXT NOT NULL,updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS funnel(stage TEXT PRIMARY KEY,count INTEGER NOT NULL);
 `);Dominion.initDominion(db);return db;
}
function count(db,stage){db.prepare('INSERT INTO funnel(stage,count) VALUES (?,1) ON CONFLICT(stage) DO UPDATE SET count=count+1').run(stage);}
function cookie(req){return String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('forge_session='))?.slice(14)||'';}
function actor(db,req){const t=cookie(req);if(!/^[0-9a-f]{64}$/.test(t))return null;return db.prepare('SELECT u.id,u.email FROM sessions s JOIN users u ON s.user_id=u.id WHERE s.token_hash=? AND s.expires>?').get(hash(t),Date.now())||null;}
function headers(res){res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','SAMEORIGIN');res.setHeader('Permissions-Policy','camera=(self), geolocation=(self), microphone=()');}
function json(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
async function read(req,max=20000){if(!String(req.headers['content-type']||'').startsWith('application/json'))throw Object.assign(Error('Expected JSON'),{status:415});let chunks=[],size=0;for await(const c of req){size+=c.length;if(size>max)throw Object.assign(Error('Request too large'),{status:413});chunks.push(c);}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw Object.assign(Error('Invalid JSON'),{status:400});}}
function createForgeServer({dbFile=path.join(ROOT,'.forge-data','accounts.sqlite'),publicOrigin='',secureCookies=publicOrigin.startsWith('https://'),staticOnly=false,coachModel=CoachModel.configured(),coachInterpret=CoachModel.interpret}={}){
 const db=staticOnly?null:initDb(dbFile),limits=new Map();let authInFlight=0,coachInFlight=0;
 function allow(req,key,max=20){const now=Date.now(),id=(req.socket.remoteAddress||'unknown')+':'+key;for(const [k,v] of limits)if(now-v.start>60000)limits.delete(k);const v=limits.get(id)||{start:now,n:0};v.n++;limits.set(id,v);return v.n<=max;}
 const sessionCookie=(value,maxAge)=>'forge_session='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+maxAge+(secureCookies?'; Secure':'');
 const newSession=(req,res,user)=>{const current=cookie(req);if(/^[0-9a-f]{64}$/.test(current))db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(current));const t=token();db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(t),user.id,Date.now()+SESSION_TTL);res.setHeader('Set-Cookie',sessionCookie(t,SESSION_TTL/1000));};
 const server=http.createServer(async(req,res)=>{
  headers(res);
  try{
   const u=new URL(req.url,'http://localhost'),route=u.pathname,method=req.method;
   if(route.startsWith('/api/')){
    if(staticOnly)return json(res,404,{error:'Account service is disabled in static mode.'});
    const expected=publicOrigin||('http://'+req.headers.host);
    if(method!=='GET'&&req.headers.origin!==expected)return json(res,403,{error:'Request origin not allowed.'});
    if(!allow(req,'api',120))return json(res,429,{error:'Slow down and try again shortly.'});
    if(route==='/api/coach/status'&&method==='GET')return json(res,200,{available:!!CoachModel.configured(coachModel)});
    if(route==='/api/session'&&method==='GET'){const a=actor(db,req);return json(res,200,{available:true,user:a?{email:a.email,id:a.id}:null});}
    if(route==='/api/events'&&method==='POST'){const b=await read(req);if(!EVENTS.has(b?.stage))return json(res,400,{error:'Invalid event.'});count(db,b.stage);return json(res,200,{ok:true});}
    if((route==='/api/register'||route==='/api/login')&&method==='POST'){
     if(!allow(req,'auth',10)||authInFlight>=4)return json(res,429,{error:'Too many attempts; try again shortly.'});
     const b=await read(req),email=typeof b?.email==='string'?b.email.trim().toLowerCase():'',password=b?.password;
     if(!validEmail(email)||!validPassword(password))return json(res,400,{error:'Use a valid email and a 12–128 character password.'});
     authInFlight++;
     try{
      const found=db.prepare('SELECT * FROM users WHERE email=?').get(email);
      if(route==='/api/register'){
       if(found)return json(res,409,{error:'Unable to register. Try signing in.'});
       const salt=token(),credential=await secret(password,salt),user={id:crypto.randomUUID(),email};
       try{db.prepare('INSERT INTO users VALUES (?,?,?,?,?)').run(user.id,email,salt,credential,Date.now());}catch(e){if(String(e.message).includes('UNIQUE'))return json(res,409,{error:'Unable to register. Try signing in.'});throw e;}
       newSession(req,res,user);count(db,'account_created');return json(res,201,{user});
      }
      const calculated=await secret(password,found?.salt||'0'.repeat(64));
      if(!found||!crypto.timingSafeEqual(Buffer.from(calculated,'hex'),Buffer.from(found.credential,'hex')))return json(res,401,{error:'Email or password incorrect.'});
      const user={id:found.id,email:found.email};newSession(req,res,user);return json(res,200,{user});
     }finally{authInFlight--;}
    }
    const user=actor(db,req);if(!user)return json(res,401,{error:'Sign in first.'});
    if(req.headers['x-forge-account']!==user.id)return json(res,409,{error:'Account changed. Refresh your account before continuing.'});
    if(route==='/api/coach/interpret'&&method==='POST'){
     if(!CoachModel.configured(coachModel))return json(res,503,{error:'Optional local model is not configured.'});
     if(!allow(req,'coach',10)||coachInFlight>=2)return json(res,429,{error:'Coach busy. Try the offline coach.'});
     const b=await read(req,2048);if(b?.consent!==true||typeof b.question!=='string'||!b.question.trim()||b.question.length>240||Object.keys(b).some(k=>!['consent','question'].includes(k)))return json(res,400,{error:'Only a short question and explicit consent are accepted.'});
     if(actor(db,req)?.id!==user.id)return json(res,401,{error:'Session changed. Sign in again.'});
     if(coachInFlight>=2)return json(res,429,{error:'Coach busy. Try the offline coach.'});
     coachInFlight++;try{const topic=await coachInterpret(b.question,{model:coachModel});if(actor(db,req)?.id!==user.id)return json(res,401,{error:'Session changed. Sign in again.'});return json(res,200,{topic:require('../coach-engine.js').topics.includes(topic)?topic:'unknown'});}catch{return json(res,503,{error:'Local model unavailable. Use the offline coach.'});}finally{coachInFlight--;}
    }
    if(route==='/api/dominion'&&method==='GET')return json(res,200,Dominion.dashboard(db,user.id,Date.now()));
    if(route.startsWith('/api/dominion/')&&method==='POST'){const b=await read(req);if(actor(db,req)?.id!==user.id)return json(res,401,{error:'Session changed. Sign in again.'});const result=Dominion.action(db,user.id,route.slice('/api/dominion/'.length),b,Date.now());return json(res,result.status,result.body);}
    if(route==='/api/logout'&&method==='POST'){db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(cookie(req)));res.setHeader('Set-Cookie',sessionCookie('',0));return json(res,200,{ok:true});}
    if(route==='/api/backup'&&method==='GET'){const row=db.prepare('SELECT revision,envelope,updated FROM backups WHERE user_id=?').get(user.id);return json(res,200,row?{revision:row.revision,envelope:JSON.parse(row.envelope),updated:row.updated}:{revision:0,envelope:null,updated:null});}
    if(route==='/api/backup'&&method==='PUT'){const b=await read(req,16005000);if(!Number.isInteger(b?.expectedRevision)||b.expectedRevision<0||!encryptedEnvelope(b.envelope))return json(res,400,{error:'A valid encrypted backup and expected revision are required.'});const existing=db.prepare('SELECT revision FROM backups WHERE user_id=?').get(user.id);const rev=existing?.revision||0;if(rev!==b.expectedRevision)return json(res,409,{error:'Backup changed on another device. Reload the latest revision before saving.'});const newRev=rev+1;db.prepare('INSERT INTO backups VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET revision=excluded.revision,envelope=excluded.envelope,updated=excluded.updated').run(user.id,newRev,JSON.stringify(b.envelope),Date.now());return json(res,200,{revision:newRev});}
    if(route==='/api/interest'&&method==='GET'){return json(res,200,{tier:db.prepare('SELECT tier FROM interests WHERE user_id=?').get(user.id)?.tier||null});}
    if(route==='/api/interest'&&method==='POST'){const b=await read(req);if(!TIERS.has(b?.tier))return json(res,400,{error:'Unknown membership.'});db.prepare('INSERT INTO interests VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET tier=excluded.tier,updated=excluded.updated').run(user.id,b.tier,Date.now());count(db,'plan_interest');return json(res,200,{tier:b.tier,paid:false});}
    if(route==='/api/account'&&method==='DELETE'){const b=await read(req);const found=db.prepare('SELECT salt,credential FROM users WHERE id=?').get(user.id);if(!validPassword(b?.password)||!allow(req,'delete',5))return json(res,400,{error:'Password required.'});const calculated=await secret(b.password,found.salt);if(!crypto.timingSafeEqual(Buffer.from(calculated,'hex'),Buffer.from(found.credential,'hex')))return json(res,401,{error:'Password incorrect.'});Dominion.deleteAccount(db,user.id);res.setHeader('Set-Cookie',sessionCookie('',0));return json(res,200,{ok:true});}
    return json(res,404,{error:'Not found.'});
   }
   if(method!=='GET'&&method!=='HEAD')return json(res,405,{error:'Method not allowed.'});
   const name=route==='/'?'index.html':decodeURIComponent(route.slice(1));
   if(!STATIC.has(name))return json(res,404,{error:'Not found.'});
   const full=path.join(ROOT,name);if(!fs.existsSync(full))return json(res,404,{error:'Not found.'});
   const type=TYPES[path.extname(full)]||'application/octet-stream',size=fs.statSync(full).size,head={'Content-Type':type,'Cache-Control':'no-cache','Content-Length':size};
   if(type==='video/mp4'){
    head['Accept-Ranges']='bytes';
    if(req.headers.range){const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);let start=m&&m[1]?Number(m[1]):m&&m[2]?Math.max(0,size-Number(m[2])):NaN,end=m&&m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
     if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start){res.writeHead(416,{'Content-Range':'bytes */'+size,'Accept-Ranges':'bytes'});res.end();return;}
     res.writeHead(206,{...head,'Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+size});
     if(method==='HEAD')res.end();else fs.createReadStream(full,{start,end}).pipe(res);return;
    }
   }
   res.writeHead(200,head);if(method==='HEAD')res.end();else fs.createReadStream(full).pipe(res);
  }catch(e){if(res.headersSent){res.end();return;}json(res,e.status||500,{error:e.status?e.message:'Unable to complete request.'});}
 });
 server.on('close',()=>db?.close());return server;
}
if(require.main===module){const arg=k=>{const i=process.argv.indexOf(k);return i<0?undefined:process.argv[i+1];};const port=Number(arg('--port')||process.env.PORT||8080),host=arg('--host')||process.env.HOST||'127.0.0.1',origin=process.env.FORGE_PUBLIC_ORIGIN||'';if(host!=='127.0.0.1'&&host!=='localhost'&&!origin.startsWith('https://'))throw Error('Public binding requires FORGE_PUBLIC_ORIGIN HTTPS, TLS proxy and appropriate operations review.');createForgeServer({dbFile:process.env.FORGE_DB||undefined,publicOrigin:origin,staticOnly:process.argv.includes('--static')}).listen(port,host,()=>console.log('FORGE Coach listening on http://'+host+':'+port));}
module.exports={createForgeServer,encryptedEnvelope,initDb};
