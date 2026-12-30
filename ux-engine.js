/* Legacy UX compatibility. All canonical training weights are kilograms. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ForgeUX=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const factor=0.45359237, unit=u=>u==='lb'?'lb':'kg', round=n=>Math.round(n*1e8)/1e8;
 const toKg=(n,u)=>round(Number(n)*(unit(u)==='lb'?factor:1));
 const display=(n,u)=>Math.round(Number(n)/(unit(u)==='lb'?factor:1)*100)/100;
 function plates(s,u,fromLegacy=false){
   return String(s||'').split(/[,;\n]/).filter(x=>x.trim()).map(x=>{
     const m=x.trim().match(/^([\d.]+)\s*(?:kg|lbs?)?\s*[x×*]\s*(\d+)$/i);
     if(!m||!Number.isFinite(+m[1])||+m[1]<=0||+m[2]<=0||+m[2]>1000)throw Error('Invalid plate inventory');
     return (fromLegacy?toKg(+m[1],u):display(+m[1],u))+'x'+m[2];
   }).join(', ');
 }
 function convert(input){
   if(!input||!input.profile||typeof input.profile!=='object'||Array.isArray(input.profile)||!Array.isArray(input.sessions))throw Error('Invalid legacy workout data');
   const x=JSON.parse(JSON.stringify(input)), p=x.profile, u=unit(p.unit);
   if(p.unit!=null&&!['kg','lb'].includes(p.unit))throw Error('Unknown legacy weight unit');
   const weight=n=>{if(!Number.isFinite(n)||n<0)throw Error('Invalid legacy weight');return toKg(n,u);};
   if(p.bw!=null)p.bw=weight(p.bw);
   if(p.bwLog!==undefined){if(!Array.isArray(p.bwLog))throw Error('Invalid weight history');p.bwLog=p.bwLog.map(r=>({t:r.t,kg:weight(r.v??r.kg)}));}
   if(p.gyms!==undefined){if(!Array.isArray(p.gyms)||!p.gyms.length)throw Error('Invalid gyms');for(const g of p.gyms){for(const k of ['bar','dbInc','inc'])g[k]=weight(g[k]);g.plates=plates(g.plates,u,true);}}
   for(const s of [...x.sessions,...(x.active?[x.active]:[])]){if(!Array.isArray(s.items))throw Error('Invalid workout items');for(const it of s.items){if(!Array.isArray(it.rows))throw Error('Invalid workout sets');for(const r of it.rows)r.w=weight(r.w);}}
   p.displayUnit=u;p.unit='kg';
   return {profile:p,plan:x.plan||null,sessions:x.sessions,active:x.active||null};
 }
 function legacyLocal(s){
   const prefix='forge3d:v1:', raw=s.getItem(prefix+'profile');
   if(raw===null)return null;
   const read=k=>JSON.parse(s.getItem(prefix+k)||'null'),sessions=[];
   for(let i=0;i<s.length;i++){const key=s.key(i);if(key?.startsWith(prefix+'s-'))sessions.push(JSON.parse(s.getItem(key)));}
   sessions.sort((a,b)=>b.startedAt-a.startedAt);
   return convert({profile:JSON.parse(raw),plan:read('plan'),sessions,active:read('active')});
 }
 function backup(b){return b?.app==='forge3d'?{version:1,data:{'forge3d.state.v1':JSON.stringify(convert(b))}}:b;}
 return {toKg,display,plates,convert,legacyLocal,backup,unit};
});
