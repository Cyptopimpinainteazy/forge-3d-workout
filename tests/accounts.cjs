'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{createForgeServer,encryptedEnvelope}=require('../server/app.cjs'),{randomBytes}=require('node:crypto'),http=require('node:http');
const envelope=()=>({version:2,salt:randomBytes(16).toString('base64'),iv:randomBytes(12).toString('base64'),ciphertext:randomBytes(64).toString('base64')});
test('real HTTP account service: authorization, backup isolation, revision check, interest, logout and deletion',async()=>{
 const server=createForgeServer({dbFile:':memory:'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const identities=new Map();
 const call=async(route,method='GET',body,cookie='',origin=base,expected=identities.get(cookie))=>{const res=await fetch(base+route,{method,headers:{...(body!==undefined?{'content-type':'application/json',origin}:{}),...(cookie?{cookie}:{}),...(expected?{'x-forge-account':expected}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const data=await res.json(),set=res.headers.get('set-cookie');if(set&&data.user)identities.set(set.split(';')[0],data.user.id);return {status:res.status,body:data,cookie:set,raw:res};};
 try{
 const guest=await call('/api/session');a.equal(guest.body.user,null);a.equal((await call('/api/backup')).status,401);
 const p={email:'fixture-one@example.invalid',password:'test-only-password-123'};
 a.equal((await call('/api/register','POST',p,'','https://evil.invalid')).status,403);
 a.equal((await call('/api/register','POST',{...p,password:'short'})).status,400);
 const first=await call('/api/register','POST',p);a.equal(first.status,201);a.match(first.cookie,/HttpOnly/);a.match(first.cookie,/SameSite=Strict/);const ca=first.cookie.split(';')[0];
 a.equal((await call('/api/session','GET',undefined,ca)).body.user.email,p.email);
 const blank=await call('/api/backup','GET',undefined,ca);a.equal(blank.body.revision,0);
 a.equal((await call('/api/backup','PUT',{expectedRevision:0,envelope:{version:1,data:{}}},ca)).status,400);
 const box=envelope();a.ok(encryptedEnvelope(box));const save=await call('/api/backup','PUT',{expectedRevision:0,envelope:box},ca);a.equal(save.body.revision,1);
 a.equal((await call('/api/backup','PUT',{expectedRevision:0,envelope:envelope()},ca)).status,409);
 a.deepEqual((await call('/api/backup','GET',undefined,ca)).body.envelope,box);
 const p2={email:'fixture-two@example.invalid',password:'test-only-password-456'},second=await call('/api/register','POST',p2),cb=second.cookie.split(';')[0];
 a.equal((await call('/api/backup','GET',undefined,cb)).body.revision,0);
 // A second tab replaces the ambient cookie, but the original tab still expects the first identity.
 a.equal((await call('/api/backup','GET',undefined,cb,base,first.body.user.id)).status,409);
 a.equal((await call('/api/backup','PUT',{expectedRevision:0,envelope:box},cb,base,first.body.user.id)).status,409);
 a.equal((await call('/api/interest','POST',{tier:'elite'},cb,base,first.body.user.id)).status,409);
 a.equal((await call('/api/backup','GET',undefined,cb)).body.revision,0);
 a.equal((await call('/api/interest','POST',{tier:'monthly'},ca)).status,400);
 a.deepEqual((await call('/api/interest','POST',{tier:'pro'},ca)).body,{tier:'pro',paid:false});
 a.equal((await call('/api/interest','GET',undefined,cb)).body.tier,null);
 a.equal((await call('/api/events','POST',{stage:'landing_view'})).status,200);a.equal((await call('/api/events','POST',{stage:'private-health'})).status,400);
 a.equal((await call('/api/login','POST',{...p,password:'wrong-password-123'})).status,401);
 a.equal((await call('/api/logout','POST',{},ca)).status,200);a.equal((await call('/api/backup','GET',undefined,ca)).status,401);
 const again=await call('/api/login','POST',p),newCookie=again.cookie.split(';')[0];a.equal(again.status,200);a.equal((await call('/api/backup','GET',undefined,newCookie)).body.revision,1);
 a.equal((await call('/api/account','DELETE',{password:'wrong-password-123'},newCookie)).status,401);
 a.equal((await call('/api/account','DELETE',{password:p.password},newCookie)).status,200);a.equal((await call('/api/session','GET',undefined,newCookie)).body.user,null);
 const recreated=await call('/api/register','POST',p);a.equal(recreated.status,201);a.equal((await call('/api/backup','GET',undefined,recreated.cookie.split(';')[0])).body.revision,0);
 for(const file of ['/','/welcome.html','/genesis-engine.js','/account.js'])a.equal((await fetch(base+file)).status,200);
 a.equal((await fetch(base+'/server/app.cjs')).status,404);a.equal((await fetch(base+'/.forge-data/accounts.sqlite')).status,404);
 }finally{await new Promise(r=>server.close(r));}
});

test('static mode uses the allowlist and disables account APIs without creating a database',async()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'forge-static-')),dbFile=path.join(dir,'private','accounts.sqlite');
 const server=createForgeServer({dbFile,staticOnly:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 try{
  a.equal((await fetch(base+'/')).status,200);a.equal((await fetch(base+'/api/session')).status,404);
  for(const file of ['/.forge-data/accounts.sqlite','/.forge-data/accounts.sqlite-wal','/.forge-data/accounts.sqlite-shm','/server/app.cjs','/.git/config'])a.equal((await fetch(base+file)).status,404);
  a.equal(fs.existsSync(dbFile),false);
 }finally{await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});}
});
