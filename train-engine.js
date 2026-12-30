/* FORGE TRAIN — local, deterministic workout sequencing, clock and progression decisions. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./calisthenics-engine.js'):root.CaliEngine);if(typeof module==='object'&&module.exports)module.exports=api;else root.ForgeTrain=api;})(typeof globalThis!=='undefined'?globalThis:this,E=>{
'use strict';
const prepSeconds=5,estimate=r=>r.items.reduce((n,s)=>n+s.sets*((E.byId(s.id).mode==='reps'?s.target*3:s.target)+s.rest+prepSeconds),0);
const workExercise=e=>!['warmup','mobility','interval'].includes(e.category);
function choices(opts,mode){return E.exercises.filter(e=>E.allowed(e,opts)&&(mode==='hiit'?e.mode==='timed'&&e.category==='interval':e.mode==='reps'&&workExercise(e)));}
function build(o){
 if(!o||!['hiit','superset'].includes(o.mode)||!Number.isInteger(o.level)||o.level<0||o.level>2||!Array.isArray(o.equipment)||!o.equipment.includes('floor')||o.equipment.some(x=>!Object.hasOwn(E.equip,x))||!Number.isInteger(o.minutes)||o.minutes<5||o.minutes>60||!Number.isInteger(o.rounds)||o.rounds<1||o.rounds>6||![15,20,25,30,40,45,60].includes(o.work)||![30,45,60,75,90,120].includes(o.rest)||typeof o.warmup!=='boolean'||typeof o.cooldown!=='boolean')throw Error('Choose valid TRAIN settings.');
 const pool=choices(o,o.mode),sort=(a,b)=>(o.readiness?.[b.m]??1)-(o.readiness?.[a.m]??1)||a.level-b.level||a.name.localeCompare(b.name);
 const simple=E.exercises.filter(e=>E.allowed(e,o)&&e.mode!=='reps').sort(sort);
 const phase=(category,enabled)=>enabled?simple.filter(e=>e.category===category).slice(0,2).map(e=>E.step(e.id,1,Math.min(e.target,25),15)):[];
 const warm=phase('warmup',o.warmup),cool=phase('mobility',o.cooldown);
 let body;
 if(o.mode==='superset'){
  if(o.first===o.second)throw Error('Choose two distinct exercises.');
  const first=pool.find(e=>e.id===o.first),second=pool.find(e=>e.id===o.second);
  if(!first||!second)throw Error('Choose compatible movements for your experience, equipment and exclusions.');
  body=Array.from({length:o.rounds},()=>[E.step(first.id,1,first.target,15),E.step(second.id,1,second.target,o.rest)]).flat();
 }else{
  if(pool.length<2)throw Error('No compatible pair of timed movements.');
  const moves=pool.slice().sort(sort);
  const available=o.minutes*60-estimate({items:[...warm,...cool]});
  const count=Math.min(4,moves.length,Math.floor((20-warm.length-cool.length)/o.rounds),Math.floor(available/(o.rounds*(o.work+o.rest+prepSeconds))));
  if(count<2)throw Error('Rounds and intervals exceed the time budget; reduce rounds or increase minutes.');
  body=Array.from({length:o.rounds},()=>moves.slice(0,count).map(e=>E.step(e.id,1,o.work,o.rest))).flat();
 }
 const routine={name:'TRAIN '+(o.mode==='hiit'?'HIIT':'Superset')+' · '+o.rounds+' round'+(o.rounds===1?'':'s'),items:[...warm,...body,...cool]};
 if(!E.validRoutine(routine)||estimate(routine)>o.minutes*60)throw Error('Rounds and intervals exceed the time budget; reduce rounds or increase minutes.');
 return routine;
}
function clock(a){const n=a&&E.nextSet(a);return {phase:'ready',end:0,paused:0,activeId:a?.id||null,key:n?n.index+':'+n.set:''};}
function begin(c,phase,seconds,now=Date.now()){
 if(!['prep','hold','rest'].includes(phase)||!Number.isInteger(seconds)||seconds<1||seconds>300)throw Error('Invalid clock interval.');
 return {...c,phase,end:now+seconds*1000,paused:0};
}
const remaining=(c,now=Date.now())=>c.paused||Math.max(0,Math.ceil((c.end-now)/1000));
function toggle(c,now=Date.now()){
 if(!['prep','hold','rest'].includes(c.phase))return {...c};
 return c.paused?{...c,end:now+c.paused*1000,paused:0}:{...c,paused:Math.max(1,Math.min(300,remaining(c,now)))};
}
function extend(c,now=Date.now()){
 if(c.phase!=='rest')return {...c};const sec=Math.min(300,remaining(c,now)+30);
 return c.paused?{...c,paused:sec}:{...c,end:now+sec*1000};
}
function progress(s,sessions,context={}){
 const e=E.byId(s.id);if(!e||!workExercise(e))return {action:'hold',target:s.target,reason:'Keep your planned interval or mobility target.'};
 const unit=e.mode==='reps'?1:Math.max(1,Math.min(5,Math.floor(s.target*.1))),max=e.mode==='reps'?60:180,readiness=context.readiness;
 if(context.low||Number.isFinite(readiness)&&readiness<.5)return {action:'reduce',target:Math.max(1,s.target-unit),reason:'Estimated recovery is low. Consider rest or fewer reps/seconds.'};
 const now=context.now??Date.now(),cutoff=now-42*86400000;
 const byDate=(sessions||[]).filter(x=>x?.source==='calisthenics'&&x.complete===true&&Number.isFinite(x.startedAt)&&x.startedAt>=cutoff&&x.startedAt<=now&&Array.isArray(x.items)).sort((a,b)=>b.startedAt-a.startedAt),seen=new Set(),history=[];
 for(const v of byDate){if(seen.has(v.id))continue;seen.add(v.id);const rows=v.items.filter(i=>i.exId===s.id).flatMap(i=>i.rows||[]).filter(r=>r.type==='work'&&r.done!==false);if(rows.length)history.push(rows);if(history.length===2)break;}
 const values=r=>e.mode==='reps'?r.reps:r.seconds;
 if(history[0]?.some(r=>r.effort==='hard'||values(r)<s.target))return {action:'reduce',target:Math.max(1,s.target-unit),reason:'Recent sets were hard or below target. Consider maintaining or reducing.'};
 if(Number.isFinite(readiness)&&readiness>=.7&&history.length===2&&history.every(rows=>rows.length>=s.sets&&rows.every(r=>Number.isInteger(values(r))&&values(r)>=s.target&&['ideal','easy'].includes(r.effort)))&&s.target<max)return {action:'increase',target:Math.min(max,s.target+unit),reason:'Two recent completed sessions met this target. Consider a small increase if form feels controlled.'};
 return {action:'hold',target:s.target,reason:'Maintain the target until consistent controlled performance and recovery are recorded.'};
}
return {build,choices,estimate,clock,begin,remaining,toggle,extend,progress};
});
