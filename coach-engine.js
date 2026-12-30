/* FORGE COACH: private, deterministic planning and grounded conversational guidance. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./calisthenics-engine.js'):root.CaliEngine,typeof module==='object'&&module.exports?require('./train-engine.js'):root.ForgeTrain);if(typeof module==='object'&&module.exports)module.exports=api;else root.ForgeCoach=api;})(typeof globalThis!=='undefined'?globalThis:this,(E,T)=>{
'use strict';
const goals={strength:'Strength',conditioning:'Conditioning',mobility:'Mobility and recovery',general:'General fitness'};
const durations=[5,10,15,20,30,45,60],focusNames={push:'Upper-body push',pull:'Upper-body pull',legs:'Lower body',core:'Core control',full:'Full body',interval:'Low-impact conditioning',mobility:'Gentle mobility'};
const patterns={1:[0],2:[0,3],3:[0,2,4],4:[0,1,3,5],5:[0,1,2,4,5],6:[0,1,2,3,4,5]};
const cycles={strength:['push','legs','pull','mobility','full','core'],conditioning:['interval','core','mobility','full','interval','mobility'],mobility:['mobility'],general:['full','mobility','legs','core','mobility','pull']};
const topics=['today','recovery','progress','schedule','equipment','safety','nutrition','unknown'];
const cleanArray=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'):[];
function validPrefs(p){return !!p&&typeof p.goal==='string'&&Object.hasOwn(goals,p.goal)&&Number.isInteger(p.level)&&p.level>=0&&p.level<=2&&Object.hasOwn(patterns,p.days)&&Number.isInteger(p.days)&&durations.includes(p.minutes)&&Array.isArray(p.equipment)&&p.equipment.includes('floor')&&new Set(p.equipment).size===p.equipment.length&&p.equipment.every(e=>typeof e==='string'&&Object.hasOwn(E.equip,e));}
function defaults(genesis){const p={goal:'general',level:0,days:3,minutes:15,equipment:['floor']};if(!genesis)return p;for(const k of ['goal','level','days','minutes','equipment'])if(Object.hasOwn(genesis,k))p[k]=genesis[k];return validPrefs(p)?structuredClone(p):{goal:'general',level:0,days:3,minutes:15,equipment:['floor']};}
const validProfile=p=>!!p&&p.version===1&&validPrefs(p.preferences);
const known=(v)=>Number.isFinite(v)&&v>=0&&v<=1;
function muscleReady(e,map){const rs=[e.m,...e.sec].map(m=>map?.[m]);return {low:rs.some(r=>known(r)&&r<.5),known:rs.every(known),min:rs.filter(known).length?Math.min(...rs.filter(known)):null};}
function history(sessions,now){const ids=new Set();return (Array.isArray(sessions)?sessions:[]).filter(s=>s&&typeof s.id==='string'&&Number.isFinite(s.startedAt)&&s.startedAt<=now&&s.startedAt>=now-42*86400000&&Array.isArray(s.items)).sort((a,b)=>b.startedAt-a.startedAt).filter(s=>!ids.has(s.id)&&ids.add(s.id));}
function completedRows(s,id){return (s.items||[]).filter(i=>i?.exId===id&&Array.isArray(i.rows)).flatMap(i=>i.rows).filter(r=>r&&r.type==='work'&&r.done!==false);}
function recovery(ctx){const check=['normal','low','unknown'].includes(ctx.check)?ctx.check:'unknown',entries=Object.entries(ctx.readiness||{}).filter(([,r])=>known(r)),low=entries.filter(([,r])=>r<.5).map(([id])=>id);return {check,low,known:entries.length,status:check==='low'?'rest':low.length?'adapt':check==='normal'?'normal':'unknown'};}
function dayFocus(p,index=0){return cycles[p.goal][index%cycles[p.goal].length];}
const lightIntervals=new Set(['cali-standing-alternating-knee-lift','cali-timed-bodyweight-squat','cali-controlled-step-jacks','cali-elevated-mountain-climber']);
const supports={'cali-incline-push-up':['bench'],'cali-decline-push-up':['bench'],'cali-bench-dip':['bench'],'cali-pistol-squat-progression':['bench','box'],'cali-step-up':['box'],'cali-elevated-mountain-climber':['bench']};
function available(e,opts){return e.id!=='cali-nordic-hamstring-curl'&&E.allowed(e,opts)&&(!supports[e.id]||supports[e.id].some(x=>opts.equipment.includes(x)));}
function focusIndex(p,ctx){const now=ctx.now??Date.now(),d=new Date(now);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));const seen=new Set(history(ctx.sessions,now).filter(s=>s.startedAt>=+d&&(s.source!=='calisthenics'||s.complete===true)&&s.items.some(i=>Array.isArray(i?.rows)&&i.rows.some(r=>r?.type==='work'&&r.done!==false&&Number.isFinite(r.reps)&&r.reps>0))).map(s=>E.dateKey(new Date(s.startedAt))));return seen.size;}

function stepCost(s){return T.estimate({items:[s]});}
function recommend(p,ctx={},requested){
 if(!validPrefs(p))throw Error('Choose valid coach preferences.');
 const now=Number.isFinite(ctx.now)?ctx.now:Date.now(),hist=history(ctx.sessions,now),rec=recovery(ctx);
 const intended=Object.hasOwn(focusNames,requested)?requested:dayFocus(p,focusIndex(p,ctx));
 let focus=rec.status==='rest'?'mobility':intended;
 const opts={level:p.level,equipment:p.equipment,inj:cleanArray(ctx.inj),exclude:cleanArray(ctx.exclude)};
 const compatible=E.exercises.filter(e=>available(e,opts));
 const ready=e=>muscleReady(e,ctx.readiness);
 // A low check-in recommends rest; optional gentle movement is separate, not a prescription.
 let reasons=[rec.status==='rest'?'Your daily check-in has low-recovery flags. Rest is the priority; optional gentle mobility only if comfortable.':rec.status==='adapt'?'Estimated workload is high for some muscles. Avoiding those muscles in this session.':rec.status==='unknown'?'No valid daily check-in. Start conservatively; no automatic progression.':'Your check-in has no low-recovery flags. Adjust based on how you feel.'];
 const allowed=compatible.filter(e=>!ready(e).low);
 const sort=(a,b)=>(ready(b).min??.6)-(ready(a).min??.6)||a.level-b.level||a.name.localeCompare(b.name);
 const categories=f=>f==='full'?['push','legs','pull','core']:[f];
 let candidates=allowed.filter(e=>categories(focus).includes(e.category)&&(focus!=='interval'||lightIntervals.has(e.id))).sort(sort);
 if(!candidates.length&&focus!=='mobility'){focus='mobility';candidates=allowed.filter(e=>e.category==='mobility').sort(sort);reasons.push('No suitable movement matches the requested focus and restrictions. Switched to optional mobility.');}
 if(!candidates.length)return {routine:null,focus,requested:intended,rec,reasons:[...reasons,'No safe matching catalog movements. Rest or revise restrictions with a qualified professional.'],changes:[]};
 const budget=p.minutes*60,items=[],changes=[];
 function add(s,reason){if(items.length>=20||items.reduce((n,x)=>n+stepCost(x),0)+stepCost(s)>budget)return false;items.push(s);if(reason)changes.push({id:s.id,target:s.target,reason});return true;}
 const gentle=focus==='mobility';
 const warm=allowed.filter(e=>e.category==='warmup'&&e.mode!=='reps').sort(sort);
 if(!gentle&&budget>=240&&warm.length)add(E.step(warm[0].id,1,Math.min(warm[0].target,20),15));
 const pool=focus==='full'?[...categories(focus).map(c=>candidates.find(e=>e.category===c)).filter(Boolean),...candidates].filter((e,i,a)=>a.findIndex(x=>x.id===e.id)===i):candidates;
 let workCount=0;
 for(const e of pool){
  if(workCount>=(gentle?3:p.minutes<15?2:4))break;
  const m=ready(e),recent=hist.find(s=>s.source==='calisthenics'&&s.complete===true&&completedRows(s,e.id).length);
  const prev=recent?completedRows(recent,e.id):[],values=prev.map(r=>e.mode==='reps'?r.reps:r.seconds).filter(v=>Number.isInteger(v)&&v>0&&v<=(e.mode==='reps'?60:180));
  // Use at most the catalog baseline unless two actual controlled sessions support progression.
  let target=Math.min(e.target,e.mode==='reps'?12:30);if(values.length)target=Math.min(target,...values);
  if(!gentle&&rec.status==='normal'&&m.known&&m.min>=.7){
   const prior=hist.filter(s=>s.source==='calisthenics'&&s.complete===true&&completedRows(s,e.id).length).slice(0,2).map(s=>completedRows(s,e.id));
   const valid=r=>['ideal','easy'].includes(r.effort)&&Number.isInteger(e.mode==='reps'?r.reps:r.seconds)&&(e.mode==='reps'?r.reps:r.seconds)>0&&(e.mode==='reps'?r.reps:r.seconds)<=(e.mode==='reps'?60:180);
   if(prior.length===2&&prior.every(rows=>rows.length>=2&&rows.every(valid)))target=Math.max(target,Math.min(...prior.flat().map(r=>e.mode==='reps'?r.reps:r.seconds)));
  }
  if(gentle)target=Math.min(target,20);
  const sets=gentle||focus==='interval'||rec.status!=='normal'||p.minutes<=10?1:2;
  const rest=gentle?15:focus==='interval'?60:60;
  let reason='Conservative catalog target.';
  if(!gentle&&focus!=='interval'){
   const proposal=T.progress(E.step(e.id,sets,target,rest),hist,{readiness:m.known&&rec.check==='normal'?m.min:null,low:rec.check==='low',now});
   if(proposal.action==='reduce'||proposal.action==='increase'&&rec.status==='normal'){target=proposal.target;reason=proposal.reason;}else reason=proposal.reason;
  }
  if(add(E.step(e.id,sets,target,rest),reason)||sets>1&&add(E.step(e.id,1,target,rest),reason))workCount++;
 }
 if(!workCount)return {routine:null,focus,requested:intended,rec,reasons:[...reasons,'No movement fits this time budget. Choose more time or rest.'],changes:[]};
 if(!gentle){const cool=allowed.filter(e=>e.category==='mobility'&&e.mode!=='reps').sort(sort)[0];if(cool)add(E.step(cool.id,1,Math.min(cool.target,20),15));}
 const routine={name:'COACH · '+focusNames[focus],items};if(!E.validRoutine(routine)||T.estimate(routine)>budget)throw Error('Invalid adapted workout.');
 return {routine,focus,requested:intended,rec,reasons,changes,minutes:Math.ceil(T.estimate(routine)/60),optional:rec.status==='rest'};
}
function week(p,ctx={},now=new Date()){
 if(!validPrefs(p))throw Error('Choose valid coach preferences.');
 const base=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
 return patterns[p.days].map((offset,i)=>{const d=new Date(base);d.setDate(d.getDate()+offset);const focus=dayFocus(p,focusIndex(p,ctx)+i);const future=offset?{...ctx,check:'unknown',readiness:{},sessions:[]}:ctx;return {date:E.dateKey(d),focus,...recommend(p,future,focus)};});
}
function saveWeek(p,ctx,current,uid,now=new Date()){
 if(!E.validData(current))throw Error('Existing workout data needs attention. Export a backup before changes.');
 const data=structuredClone(current),proposed=week(p,ctx,now);let added=0,skipped=0;
 for(const row of proposed){if(!row.routine||row.optional||data.schedule.some(s=>s.date===row.date)){skipped++;continue;}
  data.schedule.push({id:uid(),date:row.date,name:row.routine.name,items:structuredClone(row.routine.items),coachFocus:row.requested});added++;
 }
 if(!E.validData(data))throw Error('Calendar is full or invalid. Existing records are unchanged.');
 return {data,added,skipped};
}
// Conservative intent routing: unsafe/medical and nutrition topics take precedence over model inference.
function intent(text){
 const s=String(text||'').toLowerCase().trim();if(!s)return 'unknown';
 if(/\b(pain|painful|injur\w*|dizz\w*|faint\w*|chest (?:pain|tightness|pressure)|breathless|shortness of breath|(?:can[’']?t|cannot|unable to|difficulty) breathe|trouble breathing|heart attack|black(?:ed)? out|passed out|loss of consciousness|stroke|seizure|palpitation\w*|pregnan\w*|medicat\w*|diagnos\w*|surgery|emergency|suicid\w*|illness|sick|fever|nause\w*|hurt\w*|disorder|overdos\w*)\b/.test(s))return 'safety';
 if(/\b(diet\w*|calori\w*|fasting|fat loss|weight loss|lose weight|cut weight|starv\w*|supplement\w*|nutrition|food|eat\w*)\b/.test(s))return 'nutrition';
 if(/\b(recover\w*|rest\w*|sleep\w*|sore\w*|fatigue\w*|tired|stress\w*)\b/.test(s))return 'recovery';
 if(/\b(progress\w*|increase|overload|stronger|weight|rep\w*|plateau|strength)\b/.test(s))return 'progress';
 if(/\b(week\w*|plan\w*|schedule\w*|program\w*|calendar)\b/.test(s))return 'schedule';
 if(/\b(equipment|dumbbell\w*|kettlebell\w*|band\w*|gym|bar|home)\b/.test(s))return 'equipment';
 if(/\b(today|workout\w*|train\w*|exercise\w*|session\w*|cardio|move\w*)\b/.test(s))return 'today';
 return 'unknown';
}
function answer(topic,p,ctx,plan){
 const r=plan||recommend(p,ctx);const fallback='Choose Today’s workout, Recovery, Progression, Weekly plan or Equipment. COACH can explain its catalog-based training suggestions, not diagnose conditions.';
 return ({
  safety:'If an exercise causes pain, dizziness or unusual symptoms, stop. Seek medical advice before resuming; call emergency services for severe or sudden symptoms such as chest pressure or trouble breathing. COACH cannot assess an injury or diagnose a condition.',
  nutrition:'COACH does not prescribe diets, calorie restriction, supplements or rapid weight loss. For personalized nutrition advice, consult a qualified registered dietitian. Your existing nutrition journal remains available.',
  today:r.routine?(r.optional?'Rest is the priority today. Optional comfortable mobility is available: ':'Your suggested session: ')+r.routine.name+' (~'+r.minutes+' min). '+r.reasons.join(' '):r.reasons.join(' '),
  recovery:r.reasons.join(' ')+' '+(r.rec.low.length?'Some muscles have low estimated readiness; the current plan excludes them. ':'')+'This is an estimate from recorded workload and your check-in, not measured physiology. Consider rest if you feel unwell; use comfortable movement rather than forcing a session.',
  progress:'Progression uses matching recent completed, controlled sessions and known recovery; unknown readiness never justifies an increase. '+(r.changes||[]).slice(0,3).map(c=>E.byId(c.id).name+': '+c.reason).join(' '),
  schedule:'Your '+p.days+'-day week rotates '+goals[p.goal].toLowerCase()+' sessions with rest days. Future sessions are conservative previews, not guaranteed prescriptions. Refresh COACH on the day to adapt to your current information.',
  equipment:'Your selected equipment: '+p.equipment.map(k=>E.equip[k]).join(', ')+'. Every planned exercise is filtered for equipment, experience and existing injury/muscle exclusions.',
  unknown:fallback
 })[topic]||fallback;
}
return {goals,durations,focusNames,topics,validPrefs,defaults,validProfile,muscleReady,history,recovery,dayFocus,recommend,week,saveWeek,intent,answer};
});
