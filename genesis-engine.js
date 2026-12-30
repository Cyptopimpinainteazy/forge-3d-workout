/* Genesis workout planning, deterministic and local. Reuses the original movement catalogue. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./calisthenics-engine.js'):root.CaliEngine);if(typeof module==='object'&&module.exports)module.exports=api;else root.ForgeGenesis=api;})(typeof globalThis!=='undefined'?globalThis:this,function(E){
'use strict';
const goals={strength:'Build strength',conditioning:'Improve conditioning',mobility:'Move more comfortably',general:'Build a consistent routine'};
const tiers=['free','pro','elite','athlete','trainer','gym'];
const modes={circuit:'Timed circuit',holds:'Timed holds',warmup:'Dynamic warm-up',mobility:'Stretch & mobility'};
const durations=[5,10,15,20,30,45,60];
const unique=a=>[...new Set(a)];
const validPrefs=p=>p&&typeof p.name==='string'&&p.name.length<=40&&Object.hasOwn(goals,p.goal)&&Number.isInteger(p.level)&&p.level>=0&&p.level<=2&&Number.isInteger(p.days)&&p.days>=1&&p.days<=6&&durations.includes(p.minutes)&&Array.isArray(p.equipment)&&p.equipment.includes('floor')&&unique(p.equipment).length===p.equipment.length&&p.equipment.every(x=>Object.hasOwn(E.equip,x))&&tiers.includes(p.tier)&&(p.baseline==null||Number.isInteger(p.baseline)&&p.baseline>=0&&p.baseline<=60);
const defaults=()=>({name:'',goal:'general',level:0,days:3,minutes:15,equipment:['floor'],tier:'free',baseline:null});
function validProfile(g){return g&&g.version===1&&['complete','skipped'].includes(g.status)&&Number.isFinite(g.updated)&&g.updated>0&&(g.status==='skipped'?g.preferences==null:validPrefs(g.preferences)&&typeof g.firstRoutineId==='string'&&g.firstRoutineId.length>0&&g.firstRoutineId.length<=100);}
function eligible(opts){return E.exercises.filter(e=>E.allowed(e,opts));}
function validTimer(o){return o&&Object.hasOwn(modes,o.mode)&&durations.includes(o.minutes)&&Number.isInteger(o.level)&&o.level>=0&&o.level<=2&&[15,20,25,30,40,45,60].includes(o.work)&&[15,20,30,45,60,90].includes(o.rest)&&Number.isInteger(o.rounds)&&o.rounds>=1&&o.rounds<=6&&Array.isArray(o.equipment)&&o.equipment.includes('floor')&&o.equipment.every(x=>Object.hasOwn(E.equip,x))&&typeof o.warmup==='boolean'&&typeof o.cooldown==='boolean';}
const estimateSeconds=r=>r.items.reduce((s,it)=>s+it.sets*(it.target+it.rest),0);
function buildTimed(o){
 if(!validTimer(o))throw Error('Choose valid timer settings.');
 const allowed=eligible(o),category=o.mode==='circuit'?'interval':o.mode==='warmup'?'warmup':o.mode==='mobility'?'mobility':null;
 const pool=allowed.filter(e=>category?e.category===category:e.mode==='hold'&&!['warmup','mobility'].includes(e.category));
 if(!pool.length)throw Error('No suitable movements match your level, equipment and exclusions.');
 const score=e=>((o.readiness?.[e.m]??1)*3)+(e.level*.35);
 const sorted=pool.slice().sort((a,b)=>score(b)-score(a)||a.name.localeCompare(b.name));
 const addPhase=(cat,limit)=>allowed.filter(e=>e.category===cat).sort((a,b)=>score(b)-score(a)||a.name.localeCompare(b.name)).slice(0,limit).map(e=>E.step(e.id,1,Math.min(e.target,25),15));
 const warm=o.warmup&&o.mode!=='warmup'&&o.mode!=='mobility'?addPhase('warmup',2):[];
 const cool=o.cooldown&&o.mode!=='mobility'&&o.mode!=='warmup'?addPhase('mobility',2):[];
 // One set per movement in sequence, so rounds really alternate exercises.
 // Respect a conservative budget (including rest and 5-second preparation per set).
 const bal=o.minutes*60-[...warm,...cool].reduce((s,it)=>s+it.target+it.rest+5,0);
 const maxMoves=Math.min(sorted.length,Math.floor((20-warm.length-cool.length)/o.rounds),Math.floor(bal/(o.rounds*(o.work+o.rest+5))),4);
 if(maxMoves<1)throw Error('These rounds and intervals exceed the time budget. Reduce rounds or increase minutes.');
 const moves=sorted.slice(0,maxMoves);const body=Array.from({length:o.rounds},()=>moves.map(e=>E.step(e.id,1,o.mode==='holds'?Math.min(o.work,Math.max(e.target,15)):o.work,o.rest))).flat();
 const result={name:modes[o.mode]+' · '+o.rounds+' round'+(o.rounds===1?'':'s'),items:[...warm,...body,...cool]};
 if(!E.validRoutine(result))throw Error('Generated routine is invalid.');
 return result;
}
function firstMission(p,restrictions={}){
 if(!validPrefs(p))throw Error('Finish your athlete preferences first.');
 const o={...restrictions,level:p.level,equipment:p.equipment,minutes:p.minutes,mode:p.goal==='mobility'?'mobility':p.goal==='strength'?'holds':'circuit',work:p.level===0?20:30,rest:p.level===0?45:30,rounds:p.minutes<=10?1:2,warmup:true,cooldown:true};
 // Try lower round count, then easy prep or mobility if a requested category is excluded.
 for(const attempt of [o,{...o,rounds:1},{...o,mode:'warmup',rounds:1,warmup:false,cooldown:false}]){
   try{const r=buildTimed(attempt);return {...r,name:'Genesis · '+r.name};}catch{}
 }
 throw Error('No compatible first workout. Review your movement and equipment exclusions.');
}
function scheduleDates(now,days){
 const first=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
 return Array.from({length:days},(_,i)=>{const d=new Date(first);d.setDate(d.getDate()+Math.floor(i*7/days));return E.dateKey(d);});
}
function planCommit(p,r,current,ids,now=new Date()){
 if(!validPrefs(p)||!E.validRoutine(r)||!E.validData(current)||current.routines.length>=100||current.schedule.length+p.days>365)throw Error('Unable to create a plan. Check the saved routine/calendar limits.');
 const data=structuredClone(current),routine={id:ids(),name:r.name,items:structuredClone(r.items)};data.routines.push(routine);
 for(const date of scheduleDates(now,p.days))data.schedule.push({id:ids(),date,name:r.name,items:structuredClone(r.items)});
 if(!E.validData(data))throw Error('Unable to create a valid calendar.');
 return {genesis:{version:1,status:'complete',preferences:structuredClone(p),firstRoutineId:routine.id,updated:+now},calisthenics:data,routine};
}
return {goals,tiers,modes,durations,defaults,validPrefs,validProfile,validTimer,estimateSeconds,buildTimed,firstMission,scheduleDates,planCommit};
});
