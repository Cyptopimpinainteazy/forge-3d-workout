/* COACH generates live previews, never silently modifies a workout or calendar. */
(()=>{
'use strict';
const E=CaliEngine,C=ForgeCoach,T=ForgeTrain,host=document.getElementById('coachRoot'),h=esc;
if(!host)return;
let p=null,preview=null,week=[],focus=null,notice='',conversation=[],question='',modelAvailable=false,checking=false,busy=false,epoch=0,planKey='',scheduledId=null;
const uid=()=>globalThis.crypto?.randomUUID?.()||'coach-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const context=()=>({now:Date.now(),sessions:S.sessions,check:recoveryCheck(readRecovery()).status,readiness:Object.fromEntries(MIDS.map(m=>[m,trainedWithin(m,7)?readiness(m):null])),inj:S.profile.inj||[],exclude:S.profile.exclude||[]});
const defaults=()=>C.validProfile(S.profile.forgeCoach)?structuredClone(S.profile.forgeCoach.preferences):C.defaults(S.profile.genesis?.preferences);
function say(s){notice=s;const e=host.querySelector('#coachStatus');if(e)e.textContent=s;}
function compute(){if(!p)p=defaults();const ctx=context();preview=C.recommend(p,ctx,focus||undefined);week=C.week(p,ctx,new Date(ctx.now));planKey=JSON.stringify({preferences:p,focus,scheduledId,session:preview.routine,week:week.map(x=>[x.date,x.routine,x.optional]),check:preview.rec.check,low:preview.rec.low});}
function fresh(){const old=planKey;compute();if(scheduledId&&!S.profile.calisthenics?.schedule?.some(s=>s.id===scheduledId)){scheduledId=null;say('Scheduled session no longer exists. Review a new session.');render();return false;}if(old!==planKey){say('Your current data or settings changed. Review the refreshed session before starting or saving.');render();return false;}return true;}
function save(data){if(DB)return say('COACH preferences and schedule require on-device storage.'),false;
 if(!localStateMatches())return say('Device data changed in another tab. Reload before saving.'),false;
 const previous=S.profile;S.profile={...previous,forgeCoach:{version:1,preferences:structuredClone(p)},...(data?{calisthenics:data}:{})};
 if(!persistLocal()){S.profile=previous;return say('Save failed. Previous records are unchanged.'),false;}
 window.forgeRefresh?.();return true;
}
const opts=(list,selected)=>list.map(([key,label])=>'<option value="'+h(key)+'" '+(String(key)===String(selected)?'selected':'')+'>'+h(label)+'</option>').join('');
const field=(title,id,list,val)=>'<label class="gen-field">'+title+'<select id="'+id+'">'+opts(list,val)+'</select></label>';
const button=(act,label,cls='',disabled=false)=>'<button type="button" data-coach="'+act+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+h(label)+'</button>';
const topics={today:'Today’s workout',recovery:'Recovery',progress:'Progression',schedule:'Weekly plan',equipment:'Equipment'};
function render(){
 if(!p)compute();
 const r=preview,rec=r.rec;
 const profile='<article class="card coach-card"><h2>Personal training</h2><div class="gen-form">'+field('Goal','coachGoal',Object.entries(C.goals),p.goal)+field('Experience','coachLevel',E.levels.map((v,i)=>[i,v]),p.level)+field('Days per week','coachDays',[1,2,3,4,5,6].map(n=>[n,n]),p.days)+field('Session time','coachMinutes',C.durations.map(n=>[n,n+' min']),p.minutes)+field('Today’s focus','coachFocus',[['','Based on my goal'],...Object.entries(C.focusNames)],focus||'')+'</div><fieldset class="gen-equip"><legend>Available equipment</legend>'+Object.entries(E.equip).map(([key,label])=>'<label><input type="checkbox" data-coach-equip="'+h(key)+'" '+(p.equipment.includes(key)?'checked':'')+' '+(key==='floor'?'disabled':'')+'> '+h(label)+'</label>').join('')+'</fieldset><div class="gen-actions">'+button('savePrefs','Save preferences','pri')+button('refresh','Recalculate')+'</div><p class="mute small">Uses existing injury and muscle exclusions; edit them in Training plan. No workout or calendar is changed until you confirm.</p></article>';
 const ready='<article class="card coach-card coach-readiness"><div class="panel-head"><h2>Recovery intelligence</h2><span class="coach-chip '+h(rec.status)+'">'+h({rest:'Rest priority',adapt:'Adapt session',normal:'No flags',unknown:'Check-in needed'}[rec.status])+'</span></div><p>'+h(r.reasons[0])+'</p><div class="coach-readiness-metrics"><div><b>'+rec.known+'</b><span>Muscles with workload history</span></div><div><b>'+rec.low.length+'</b><span>Low estimated readiness</span></div></div>'+(rec.low.length?'<div class="coach-muscles">'+rec.low.map(m=>'<span>'+h(MUSCLES[m]?.n||m)+'</span>').join('')+'</div>':'')+'<p class="mute small">Estimates from logged workload and self-reported check-ins, not medical measurements.</p><div class="gen-actions"><button data-go="recovery">Check in / inspect 3D muscles</button></div></article>';
 const details=r.routine?'<div class="coach-items">'+r.routine.items.map(s=>{const e=E.byId(s.id),c=r.changes.find(c=>c.id===s.id);return '<div class="coach-item"><div><strong>'+h(e.name)+'</strong><small>'+s.sets+' × '+s.target+' '+(e.mode==='reps'?'reps':'sec')+' · '+s.rest+'s rest</small>'+(c?'<p>'+h(c.reason)+'</p>':'')+'</div><span class="model-tag">'+h(e.category)+'</span></div>';}).join('')+'</div><div class="gen-actions">'+button('start',r.optional?'Start optional mobility':'Start adaptive workout','pri')+button('edit','Review in routine lab')+'</div>':'<p class="mute">'+h(r.reasons.join(' '))+'</p>';
 const scheduled=scheduledId?S.profile.calisthenics?.schedule?.find(s=>s.id===scheduledId):null;
 const today='<article class="card coach-card coach-today"><div class="panel-head"><h2>'+h(r.optional?'Optional mobility':r.routine?.name||'Rest or reassess')+'</h2><span class="model-tag">'+(r.routine?'~'+r.minutes+' min':'No workout')+'</span></div>'+(scheduled?'<p>Recalculated calendar session · '+h(scheduled.date)+'</p>'+button('clearScheduled','Return to unscheduled recommendations'):'')+details+'<p class="mute small">Stop if a movement causes pain, dizziness or unusual symptoms. Rest is always an option.</p></article>';
 const schedule='<article class="card coach-card"><h2>Your upcoming week</h2><p class="mute small">Future days are conservative previews. Refresh on the day to account for updated check-ins and muscle readiness. Existing calendar dates are not overwritten.</p><div class="coach-week">'+week.map(d=>'<div class="coach-day"><span>'+h(d.date)+'</span><div><strong>'+h(d.routine?C.focusNames[d.focus]:'Rest / review')+'</strong><small>'+h(d.optional?'Rest priority':d.routine?'~'+d.minutes+' min · '+d.routine.items.length+' movements':'No compatible session')+'</small></div></div>').join('')+'</div>'+button('saveWeek','Add week to calendar','pri')+' <button data-go="calisthenics">Open routine lab</button></article>';
 const messages=conversation.map(m=>'<div class="coach-message '+(m.who==='You'?'user':'assistant')+'"><b>'+h(m.who)+'</b><p>'+h(m.text)+'</p></div>').join('');
 const assistant='<article class="card coach-card coach-assistant"><div class="panel-head"><h2>Ask COACH</h2><span class="coach-chip">'+(modelAvailable?'Local model available':'Offline coach')+'</span></div><p class="mute small">Personalized, explainable training Q&amp;A. Offline rules always work. An optional local model can interpret ambiguous questions; the training engine, not the model, selects the actual advice.</p><div class="coach-chat" role="log" aria-label="Coach conversation" aria-live="polite">'+(messages||'<p class="mute">Ask about today’s workout, recovery, progression, scheduling or equipment.</p>')+'</div><div class="coach-prompts">'+Object.entries(topics).map(([k,v])=>button('ask:'+k,v)).join('')+'</div><form id="coachAsk"><label class="gen-field">Ask a training question<input id="coachQuestion" maxlength="240" value="'+h(question)+'" required placeholder="How should I train today?"></label><div class="gen-actions"><button class="pri" type="submit" value="offline">Ask COACH</button>'+(modelAvailable?'<button type="submit" value="model">Interpret with local model</button>':'')+'</div></form><p class="mute small">Do not enter personal identifiers or medical details. Optional model sends only your question to the configured loopback model server after confirmation. No chat history is saved.</p>'+button('clearChat','Clear conversation')+'</article>';
 host.innerHTML='<div class="coach-banner card"><div><p class="sec">FORGE COACH · v4.3</p><h2>Your next move, informed by your training.</h2><p class="mute">Review, adapt, and launch a session from your actual workload and preferences.</p></div><p id="coachStatus" role="status" aria-live="polite">'+h(notice)+'</p></div><div class="coach-grid">'+ready+today+profile+schedule+assistant+'</div>';
}
function update(e){const el=e.target;if(el.dataset.coachEquip){const key=el.dataset.coachEquip;p.equipment=el.checked?[...new Set([...p.equipment,key])]:p.equipment.filter(x=>x!==key);}
 else if(el.id==='coachGoal')p.goal=el.value;else if(el.id==='coachLevel')p.level=+el.value;else if(el.id==='coachDays')p.days=+el.value;else if(el.id==='coachMinutes')p.minutes=+el.value;else if(el.id==='coachFocus')focus=el.value||null;else return;const id=el.id,eq=el.dataset.coachEquip;compute();notice='Preview updated. Nothing saved yet.';render();if(id)document.getElementById(id)?.focus();else if(eq)host.querySelector('[data-coach-equip="'+eq+'"]')?.focus();}
host.addEventListener('change',e=>{try{update(e);}catch(err){say(err.message);}});
host.addEventListener('input',e=>{if(e.target.id==='coachQuestion')question=e.target.value;});
async function checkModel(){if(checking)return;checking=true;try{const r=await fetch('./api/coach/status',{cache:'no-store',credentials:'same-origin'});const d=await r.json();const next=r.ok&&d.available===true;if(next!==modelAvailable){modelAvailable=next;if(location.hash==='#coach')render();}}catch{modelAvailable=false;}finally{checking=false;}}
function append(q,a,source='Offline COACH'){conversation.push({who:'You',text:q},{who:source,text:a});conversation=conversation.slice(-12);question='';render();}
async function ask(q,model){if(busy)return;const n=q.trim().slice(0,240);if(!n)return;const original=C.intent(n);compute();
 if(!model||original!=='unknown'){append(n,C.answer(original,p,context(),preview));return;}
 busy=true;const ticket=++epoch;try{
 const sr=await fetch('./api/session',{cache:'no-store',credentials:'same-origin'}),ses=await sr.json();if(ticket!==epoch)return;if(!ses.user?.id)throw Error('Sign in to use the optional model.');
 if(!confirm('Send only this question using account '+ses.user.email+' to the configured local AI model server? Do not include private identifiers or health details.'))return;
 if(ticket!==epoch)return;
 const r=await fetch('./api/coach/interpret',{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Forge-Account':ses.user.id},body:JSON.stringify({question:n,consent:true})});
 if(!r.ok)throw Error('Model unavailable.');const result=await r.json();if(ticket!==epoch)return;
 // Known local intents cannot be overridden, including safety. Model may only resolve ambiguity.
 const chosen=C.topics.includes(result.topic)?result.topic:original;compute();append(n,C.answer(chosen,p,context(),preview),'Model-assisted COACH');
 }catch(err){if(ticket===epoch){compute();append(n,C.answer(original,p,context(),preview),'Offline COACH');say(err.message+' Used the offline coach instead.');}}finally{busy=false;}}
host.addEventListener('submit',e=>{if(e.target.id!=='coachAsk')return;e.preventDefault();ask(question,e.submitter?.value==='model');});
host.addEventListener('click',e=>{const b=e.target.closest('[data-coach]');if(!b)return;try{
 const [act,topic]=b.dataset.coach.split(':');
 if(act==='clearScheduled'){scheduledId=null;focus=null;compute();render();}
 else if(act==='refresh'){compute();notice='Recalculated from current device records.';render();}
 else if(act==='savePrefs'){if(save()){notice='Coach preferences saved to device.';render();}}
 else if(act==='start'||act==='edit'){if(!fresh()||!preview.routine)return;if(act==='start'&&(S.active||S.profile.calisthenics?.active)){say('Finish or resume the active workout first.');return;}window.forgeOpenGuided(preview.routine,{level:p.level,equipment:p.equipment,start:act==='start',scheduleId:scheduledId});}
 else if(act==='saveWeek'){if(!fresh())return;const result=C.saveWeek(p,context(),S.profile.calisthenics||E.defaults(),uid);if(!result.added){say('No new sessions added. Existing dates, rest-priority days and incompatible sessions were skipped.');return;}if(!confirm('Add '+result.added+' planned sessions to your existing calendar? No existing dates will be overwritten.'))return;if(save(result.data)){notice='Added '+result.added+' sessions; '+result.skipped+' skipped. Open the routine lab calendar to review.';render();}}
 else if(act==='ask'){compute();append(topics[topic]||'Training question',C.answer(topic,p,context(),preview));}
 else if(act==='clearChat'){epoch++;conversation=[];question='';render();}
 }catch(err){say(err.message);}});
window.forgeCoachRender=(config={})=>{try{p=config.reload?defaults():p||defaults();compute();render();checkModel();}catch(err){host.innerHTML='<article class="card"><h2>COACH needs valid data</h2><p>'+h(err.message)+'</p><button data-go="log">History &amp; backups</button></article>';}};
window.forgeCoachScheduled=r=>{p=defaults();scheduledId=r.id;focus=r.coachFocus;notice='Review this planned session, refreshed using current preferences and readiness.';window.forgeNavigate('coach');window.forgeCoachRender();};
function accountChanged(){epoch++;conversation=[];question='';if(location.hash==='#coach')render();}
window.addEventListener('forge-account-changed',accountChanged);
window.addEventListener('storage',e=>{if(e.key==='forge.account-change.v1')accountChanged();});
if(location.hash==='#coach')window.forgeCoachRender();
})();
