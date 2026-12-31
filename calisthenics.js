/* X3 Calisthenics Lab — local guided workouts, routine builder, calendar and skill analytics. */
(()=>{
'use strict';
const E=CaliEngine,T=ForgeTrain,root=document.getElementById('caliRoot'),clone=x=>JSON.parse(JSON.stringify(x)), uid=()=>globalThis.crypto?.randomUUID?.()||'cali-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const html=esc, by=E.byId, today=()=>E.dateKey(new Date());
let tab='builder',draft={name:'My calisthenics session',items:[]},editId=null,filter='',selectedDate=today(),month=new Date(),message='',timer={phase:'ready',end:0,paused:0,activeId:null,key:''};
let timerSaveBlocked=false;
const opts={level:0,focus:'full',duration:20,equipment:['floor']};
const TRACKS=[{title:'Ten Second Sprint',src:'music/ten-second-sprint.mp3'},{title:'Ten Second Sprint 1',src:'music/ten-second-sprint-1.mp3'},{title:'Ten Second Sprint 2',src:'music/ten-second-sprint-2.mp3'},{title:'Ten Second Sprint 3',src:'music/ten-second-sprint-3.mp3'}];
const audio=new Audio();audio.preload='auto';
const music={local:[],index:-1,shuffle:false,playing:false};
function musicList(){return [...TRACKS,...music.local];}
function playTrack(i){const list=musicList();if(!list.length)return say('Add instrumentals to start the playlist.');music.index=(i%list.length+list.length)%list.length;audio.src=list[music.index].src;audio.play().then(()=>{music.playing=true;render();}).catch(()=>{music.playing=false;say('Press play to start the music.');render();});}
function musicNext(){const list=musicList();if(!list.length)return;playTrack(music.shuffle?Math.floor(Math.random()*list.length):music.index+1);}
audio.addEventListener('ended',()=>musicNext());
audio.addEventListener('pause',()=>{music.playing=false;});
let planner={goal:'strength',days:3,weeks:4,start:'',preview:null};
function nextMonday(){const d=new Date();d.setDate(d.getDate()+(((8-d.getDay())%7)||7));return E.dateKey(d);}
function plannerPanel(p){
 if(!planner.start)planner.start=nextMonday();
 const goalOpts=Object.entries(E.goals).map(([k,g])=>'<option value="'+k+'"'+(planner.goal===k?' selected':'')+'>'+html(g.label)+'</option>').join('');
 const dayOpts=[2,3,4,5].map(n=>'<option value="'+n+'"'+(planner.days===n?' selected':'')+'>'+n+' days a week</option>').join('');
 const weekOpts=[[1,'1 week'],[2,'2 weeks'],[4,'4 weeks (about a month)']].map(([n,l])=>'<option value="'+n+'"'+(planner.weeks===n?' selected':'')+'>'+l+'</option>').join('');
 const pv=planner.preview;
 const room=pv?p.schedule.length+pv.length<=365:true;
 return '<article class="card cali-planner"><div class="panel-head"><div><p class="sec">START A PROGRAM</p><h2>Build my calendar</h2></div><span class="model-tag">Experience: '+E.levels[opts.level]+'</span></div>'+
 '<p class="mute small">Choose a goal and schedule. Each workout is built from your equipment and experience, and targets rise week by week.</p>'+
 '<div class="cali-fields"><label>Goal<select id="caliGoal">'+goalOpts+'</select></label><label>Schedule<select id="caliDays">'+dayOpts+'</select></label><label>Length<select id="caliWeeks">'+weekOpts+'</select></label><label>Start date<input id="caliStart" type="date" value="'+html(planner.start)+'"></label></div>'+
 button('previewPlan','Preview plan','','pri')+
 (pv?(pv.length?'<ol class="cali-playlist">'+pv.map(x=>'<li><strong>'+html(dateLabel(x.date))+'</strong> · '+html(x.name)+' · ~'+E.minutes(x.items)+' min</li>').join('')+'</ol>'+(room?button('addPlan','Add '+pv.length+' workouts to calendar','','pri'):'<p class="small mute">The calendar holds 365 entries. Remove some first.</p>')+button('discardPlan','Discard'):'<p class="mute small">No workouts fit these settings. Add equipment or lower the experience level.</p>'):'')+
 '</article>';
}
function stageVideo(e){const f=E.videos(e.id);return f.length?'<div class="cali-videobox"><video class="cali-follow" autoplay loop muted playsinline preload="auto" src="'+html(f[0])+'" aria-label="'+html(e.name)+' follow-along video"></video></div>':'';}
function musicPanel(){const list=musicList();return '<article class="card cali-music"><div class="panel-head"><h3>Instrumentals</h3><span class="model-tag">'+list.length+' tracks</span></div>'+
'<label class="cali-field">Add instrumentals from this device<input type="file" accept="audio/*" multiple data-cali-files></label>'+
(list.length?'<ol class="cali-playlist">'+list.map((t,i)=>'<li><button type="button" data-cali="musicPlay" data-index="'+i+'" aria-pressed="'+(i===music.index)+'">'+html(t.title)+'</button></li>').join('')+'</ol>':'<p class="small mute">No tracks yet. Add audio files from this device, or send them and they will be added to the playlist.</p>')+
'<div class="cali-actions">'+button('musicPrev','Previous')+button('musicToggle',music.playing?'Pause':'Play','','pri')+button('musicNext','Next')+button('musicShuffle',music.shuffle?'Shuffle: on':'Shuffle: off')+'</div></article>';}
const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const eqLabel=e=>E.equip[e.equipment], modeLabel=e=>e.mode!=='reps'?'seconds':'reps';
const profile=()=>S.profile.calisthenics===undefined?E.defaults():S.profile.calisthenics;
const active=()=>profile()?.active;
function say(s){message=s;const e=root.querySelector('#caliStatus');if(e)e.textContent=s;}
function addPlanNow(pv,message){
 if(!pv?.length)return;
 const data=clone(profile());
 if(data.schedule.length+pv.length>365)return say('The calendar holds 365 entries. Remove some first.');
 data.schedule.push(...pv.map(x=>({...clone(x),id:uid()})));
 if(commit(data)){planner.preview=null;selectedDate=pv[0].date;month=new Date(pv[0].date+'T12:00:00');tab='calendar';say(message);render();}
}
function commit(next,rec=null){
 if(!E.validData(next))return say('Unable to save: invalid routine or session.'),false;
 const prior=S.profile.calisthenics,priorSessions=S.sessions;
 if(DB){
  S.profile.calisthenics=next;if(rec){if(S.sessions.some(s=>s.id===rec.id)){S.profile.calisthenics=prior;return say('Session already logged.'),false;}S.sessions=[rec,...S.sessions];}
  const revert=()=>{if(prior===undefined)delete S.profile.calisthenics;else S.profile.calisthenics=prior;S.sessions=priorSessions;};
  Promise.resolve(window.forgeCloudSave?.(rec)).then(ok=>{if(!ok){revert();say('Save failed. Your previous records are unchanged.');render();}});
  if(rec)renderAll();else{refreshDone();window.forgeRefresh?.();}return true;
 }
 if(!localStateMatches()){timerSaveBlocked=true;return say('Device data changed in another tab. Reload before continuing.'),false;}
 S.profile.calisthenics=next;if(rec){if(S.sessions.some(s=>s.id===rec.id)){S.profile.calisthenics=prior;return say('Session already logged.'),false;}S.sessions=[rec,...S.sessions];}
 if(!persistLocal()){if(prior===undefined)delete S.profile.calisthenics;else S.profile.calisthenics=prior;S.sessions=priorSessions;say('Storage failed. Your previous records are unchanged.');return false;}
 if(rec)renderAll();else{refreshDone();window.forgeRefresh?.();}return true;
}
function prefs(){return {...opts,inj:S.profile.inj||[],exclude:S.profile.exclude||[],favorites:profile().favorites,readiness:Object.fromEntries(MIDS.map(m=>[m,readiness(m)]))};}
function eligible(e){return E.allowed(e,prefs());}
function guidedProgress(a,n,e){if(a.name.startsWith('COACH · '))return {action:'hold',target:n.target,reason:'COACH adapted this target before launch. If readiness changes, stop and review a new session.'};return T.progress(n,S.sessions,{readiness:trainedWithin(e.m,7)?readiness(e.m):null,low:recoveryCheck(readRecovery()).status==='low'});}
function blockedItems(r){return r.items.filter(s=>!eligible(by(s.id))).map(s=>by(s.id).name);}
const checkpointKey='forge.guided.timer.v1';
function clearOldTimer(){try{sessionStorage.removeItem(checkpointKey);}catch{}}
function adoptTimer(a){timerSaveBlocked=false;timer=a?.clock||T.clock(a);clearOldTimer();}
function restoreTimer(a){
 if(!E.validActive(a))return;timerSaveBlocked=false;
 if(a.clock&&E.validClock(a)){timer=a.clock;clearOldTimer();return;}
 // Migrate a legacy per-tab checkpoint on the first successful action; old active records remain valid.
 try{const old=JSON.parse(sessionStorage.getItem(checkpointKey)||'null');if(old&&E.validClock({...a,clock:old})){timer=old;return;}}catch{}
 timer=T.clock(a);
}
function writeClock(c){const p=clone(profile());if(!p.active)return false;p.active.clock=c;if(!commit(p)){timerSaveBlocked=true;return false;}timerSaveBlocked=false;timer=c;clearOldTimer();return true;}
function setTimer(phase,seconds){return writeClock(T.begin(timer,phase,seconds));}
function timerRemaining(){return T.remaining(timer);}
function itemText(s){const e=by(s.id);return html(e.name)+' · '+s.sets+' × '+s.target+' '+modeLabel(e)+' · '+s.rest+'s rest';}
function routineCard(r,actions){return '<article class="cali-routine"><div class="row" style="justify-content:space-between;align-items:start"><h3>'+html(r.name)+'</h3><span class="model-tag">~'+E.minutes(r.items)+' min</span></div>'+(r.description?'<p class="mute small">'+html(r.description)+'</p>':'')+'<div class="small mute">'+r.items.map(s=>'<div>'+itemText(s)+'</div>').join('')+'</div><div class="cali-actions">'+actions+'</div></article>';}
function dayWorkout(r,actions){
 const steps=r.items.map((s,i)=>{const e=by(s.id),f=E.videos(e.id);return '<li class="cali-day-step"><div><strong>'+html(e.name)+'</strong><br><span class="mute small">'+s.sets+' × '+s.target+' '+modeLabel(e)+' · '+s.rest+'s rest</span></div>'+(f.length?'<video class="cali-day-clip" controls playsinline preload="none" muted src="'+html(f[0])+'" aria-label="'+html(e.name)+' demonstration"></video>':'')+'</li>';}).join('');
 return '<article class="cali-routine"><details class="cali-day-workout" open><summary><span class="cali-day-title">'+html(r.name)+'</span> <span class="model-tag">~'+E.minutes(r.items)+' min</span></summary>'+(r.description?'<p class="mute small">'+html(r.description)+'</p>':'')+'<ol class="cali-day-steps">'+steps+'</ol></details><div class="cali-actions">'+actions+'</div></article>';
}
function button(action,label,data='',cls=''){return '<button type="button" class="'+cls+'" data-cali="'+action+'"'+data+'>'+html(label)+'</button>';}
function addBtn(action,label,attr,val,cls=''){return button(action,label,' data-'+attr+'="'+html(val)+'"',cls);}
function render(){
 if(!root)return;
 const p=profile();if(!E.validData(p)){root.innerHTML='<article class="card"><h2>Calisthenics data needs attention</h2><p>Your existing records are unchanged. Export a backup before attempting recovery.</p></article>';return;}
 if(p.active){if(timer.activeId!==p.active.id||timer.key!==T.clock(p.active).key)restoreTimer(p.active);}
 const stats=E.stats(S.sessions), tabs=[['builder','Routine builder'],['programs','Programs'],['calendar','Calendar'],['skills','Skills & stats']];
 root.innerHTML='<div class="cali-tabs" role="group" aria-label="Calisthenics lab">'+tabs.map(([key,title])=>'<button type="button" data-cali="tab" data-tab="'+key+'" aria-pressed="'+(tab===key)+'">'+title+'</button>').join('')+'</div>'+
 '<p id="caliStatus" class="cali-status" role="status">'+html(message)+'</p>'+
 (p.active?guided(p.active)+musicPanel():'')+
 (tab==='builder'?builder(p):tab==='programs'?library(p):tab==='calendar'?calendar(p,stats)+plannerPanel(p):analytics(stats));
 placeClock();
}
function placeClock(){const box=root.querySelector('.cali-videobox'),c=root.querySelector('#caliClock');if(box&&c&&c.parentElement!==box)box.appendChild(c);}
function builder(p){
 const options=E.exercises.filter(eligible).filter(e=>!filter||e.category===filter).map(e=>'<option value="'+e.id+'">'+html(e.name)+' · '+E.levels[e.level]+' · '+eqLabel(e)+'</option>').join('');
 const list=draft.items.map((s,i)=>{const e=by(s.id);return '<div class="cali-step"><div class="cali-step-header"><div><h3>'+html(e.name)+'</h3><span class="mute small">'+eqLabel(e)+' · '+E.levels[e.level]+'</span></div><div class="cali-actions">'+button('move','↑',' data-index="'+i+'" data-dir="-1" aria-label="Move '+html(e.name)+' up"')+button('move','↓',' data-index="'+i+'" data-dir="1" aria-label="Move '+html(e.name)+' down"')+button('remove','×',' data-index="'+i+'" aria-label="Remove '+html(e.name)+'"')+'</div></div><div class="cali-fields"><label>Sets<input type="number" min="1" max="6" step="1" data-step="sets" data-index="'+i+'" value="'+s.sets+'"></label><label>'+modeLabel(e)+' per set<input type="number" min="1" max="'+(e.mode!=='reps'?180:60)+'" step="1" data-step="target" data-index="'+i+'" value="'+s.target+'"></label><label>Rest (sec)<input type="number" min="15" max="300" step="1" data-step="rest" data-index="'+i+'" value="'+s.rest+'"></label></div><p class="small mute">'+html(e.cue)+'</p>'+demo(e)+'</div>';}).join('');
 return '<div class="cali-grid"><article class="card cali-editor"><div class="panel-head"><h2>Workout generator</h2><span class="model-tag">Local</span></div><div class="cali-fields"><label>Experience<select id="caliLevel">'+E.levels.map((l,i)=>'<option value="'+i+'" '+(opts.level===i?'selected':'')+'>'+l+'</option>').join('')+'</select></label><label>Focus<select id="caliFocus">'+['full','push','pull','legs','core','interval','warmup','mobility'].map(f=>'<option value="'+f+'" '+(opts.focus===f?'selected':'')+'>'+(f==='full'?'Full body':f==='interval'?'Timed intervals':f==='warmup'?'Warm-up':f==='mobility'?'Stretching / mobility':f[0].toUpperCase()+f.slice(1))+'</option>').join('')+'</select></label><label>Time budget (min)<input id="caliDuration" type="number" min="5" max="60" step="5" value="'+opts.duration+'"></label></div><fieldset class="cali-equip"><legend>Available equipment</legend>'+Object.entries(E.equip).map(([key,v])=>'<label><input type="checkbox" data-equip="'+key+'" '+(opts.equipment.includes(key)?'checked':'')+' '+(key==='floor'?'disabled':'')+'>'+v+'</label>').join('')+'</fieldset><p class="small mute">Uses your level, equipment, muscle readiness and existing injury/muscle exclusions. No bar exercises without the appropriate equipment.</p>'+button('generate','Generate workout','','pri wide')+ '<div class="cali-actions">'+button('warmup','Prepend warm-up')+button('cooldown','Append stretching')+'</div>'+
 '<div class="cali-fields"><label>Movement category<select id="caliFilter"><option value="">All categories</option>'+['push','pull','legs','core','interval','warmup','mobility'].map(f=>'<option '+(filter===f?'selected':'')+'>'+f+'</option>').join('')+'</select></label><label>Exercise<select id="caliExercise">'+(options||'<option value="">No matching exercises</option>')+'</select></label></div><div class="cali-actions">'+button('add','Add exercise','','pri')+button('favorite','Favorite selected')+'</div><p class="small mute">'+E.exercises.length+' original exercise entries · rep- and time-based sets</p></article>'+
 '<article class="card cali-editor"><div class="panel-head"><h2>Custom routine</h2><span class="model-tag" id="caliEstimate">~'+E.minutes(draft.items)+' min</span></div><label class="cali-field">Routine name<input id="caliName" maxlength="100" value="'+html(draft.name)+'"></label><div class="cali-list">'+(list||'<p class="mute">Generate a workout or add exercises.</p>')+'</div><div class="cali-actions">'+button('start','Start guided workout','','pri')+button('save',editId?'Update saved routine':'Save routine')+button('clear','Clear')+'</div><div class="cali-fields"><label>Schedule date<input id="caliScheduleDate" type="date" value="'+selectedDate+'"></label></div>'+button('schedule','Add to calendar')+'</article></div>'+
 '<article class="card"><h2>My saved routines</h2><div class="cali-list">'+(p.routines.length?p.routines.map(r=>routineCard(r,addBtn('edit','Edit','id',r.id,'pri')+addBtn('startSaved','Start','id',r.id)+addBtn('deleteSaved','Delete','id',r.id))).join(''):'<p class="mute">Save a routine to reuse it anytime.</p>')+'</div></article>';
}
function library(p){return '<article class="card"><div class="panel-head"><h2>X3 bodyweight programs</h2><span class="model-tag">'+E.programs.length+' sessions</span></div><p class="mute">Original sessions for progressive practice. Load a session into the editor to adapt it to your experience and equipment.</p><div class="cali-grid">'+E.programs.map((r,i)=>routineCard(r,addBtn('loadProgram','Customize','index',i,'pri')+addBtn('programToCalendar','Add to calendar','index',i,'')+'<span class="small mute" style="align-self:center">'+E.levels[r.level]+'</span>')).join('')+'</div></article>';}
function calendar(p,stats){
 const y=month.getFullYear(),m=month.getMonth(),first=new Date(y,m,1),len=new Date(y,m+1,0).getDate(),offset=(first.getDay()+6)%7;
 const entries=p.schedule.filter(r=>r.date===selectedDate);
 let cells=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>'<span class="weekday">'+d+'</span>').join('')+'<span></span>'.repeat(offset);
 for(let i=1;i<=len;i++){const key=E.dateKey(new Date(y,m,i)),planned=p.schedule.some(r=>r.date===key),done=!!stats.days[key];cells+='<button type="button" data-cali="day" data-date="'+key+'" aria-label="'+dateLabel(key)+(planned?', scheduled':'')+(done?', trained':'')+'" aria-pressed="'+(key===selectedDate)+'" '+(key===today()?'aria-current="date"':'')+'>'+i+(planned||done?'<span class="date-dot '+(done?'done':'')+'" aria-hidden="true"></span>':'')+'</button>';}
 return '<div class="cali-grid"><article class="card"><div class="panel-head">'+button('month','‹',' data-dir="-1" aria-label="Previous month"')+'<h2>'+html(first.toLocaleDateString(undefined,{month:'long',year:'numeric'}))+'</h2>'+button('month','›',' data-dir="1" aria-label="Next month"')+'</div><div class="cali-calendar">'+cells+'</div><p class="small mute">Orange: scheduled · Green: recorded calisthenics session</p>'+button('today','Today')+'</article><article class="card"><h2>'+html(dateLabel(selectedDate))+'</h2><p class="mute">'+(stats.days[selectedDate]||0)+' guided sessions logged on this date.</p><div class="cali-list">'+(entries.length?entries.map(r=>dayWorkout(r,addBtn('startScheduled','Start','id',r.id,'pri')+addBtn('removeSchedule','Remove','id',r.id)+(S.sessions.some(s=>s.scheduleId===r.id&&s.complete)?'<span class="achieved">Completed</span>':S.sessions.some(s=>s.scheduleId===r.id)?'<span class="mute small">Partially logged</span>':'') )).join(''):'<p class="mute">No scheduled routines.</p>')+'</div>'+button('newScheduled','Build a routine for this day','','pri')+'</article></div>';
}
function analytics(st){
 const top=(data,name)=>Object.entries(data).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id,n])=>'<div class="cali-row-stat"><div class="row"><span>'+html(name(id))+'</span><span class="mute small">'+n+' sets</span></div><div class="cali-bar"><i style="width:'+Math.min(100,n/Math.max(1,st.sets)*100)+'%"></i></div></div>').join('')||'<p class="mute">Log completed sets to see your stats.</p>';
 const week=new Date(),start=new Date(week.getFullYear(),week.getMonth(),week.getDate()-((week.getDay()+6)%7));
 const weekCount=Object.entries(st.days).filter(([d])=>d>=E.dateKey(start)&&d<=today()).reduce((n,[,v])=>n+v,0), monthCount=Object.entries(st.days).filter(([d])=>d.startsWith(today().slice(0,7))).reduce((n,[,v])=>n+v,0);
 const cards=[[st.count,'Sessions'],[st.sets,'Working sets'],[st.reps,'Repetitions'],[st.seconds,'Work seconds'],[st.warmSeconds,'Warm-up seconds'],[st.mobilitySeconds,'Stretch seconds'],[st.days[today()]||0,'Today'],[weekCount,'This week'],[monthCount,'This month']];
 return '<div class="cali-analytics">'+cards.map(([n,label])=>'<div class="cali-stat"><strong>'+n.toLocaleString()+'</strong><span>'+label+'</span></div>').join('')+'</div><div class="cali-grid"><article class="card"><h2>Skill pathways</h2><p class="mute small">Benchmarks are practice milestones based on your logged best sets, not medical or technique certification. Advance only when the movement feels controlled.</p>'+E.skills.map(g=>{const first=g.ids.findIndex((id,i)=>(st.best[id]||0)<g.goals[i]);return '<div class="cali-skill"><h3>'+html(g.name)+'</h3><ol>'+g.ids.map((id,i)=>{const done=(st.best[id]||0)>=g.goals[i];return '<li><div><b>'+html(by(id).name)+'</b><div class="mute small">Best '+(st.best[id]||0)+' / '+g.goals[i]+' '+modeLabel(by(id))+'</div></div><span class="'+(done?'achieved':i===first?'next':'mute')+'">'+(done?'Met':i===first?'Practice':'Later')+'</span></li>';}).join('')+'</ol></div>';}).join('')+'</article><div><article class="card"><h2>Top muscles</h2>'+top(st.muscles,id=>MUSCLES[id]?.n||id)+'</article><article class="card"><h2>Top exercises</h2>'+top(st.exercises,id=>by(id)?.name||id)+'</article></div></div>';
}
function demo(e){const files=E.videos(e.id);if(!files.length)return '<p class="mute small">Movement cue below; a video reference is not available for this exercise.</p>';return '<div class="cali-demo">'+files.map((f,i)=>'<figure><video controls muted loop playsinline preload="metadata" src="'+html(f)+'" aria-label="'+html(e.name)+' demonstration'+(i?' '+(i+1):'')+'"></video><figcaption class="small mute">'+(i?'Alternate schematic reference':'Schematic movement reference')+'</figcaption></figure>').join('')+'</div>';}
function guided(a){
 const n=E.nextSet(a),all=a.items.reduce((v,s)=>v+s.sets,0),done=a.records.length,skipped=(a.skipped||[]).length;
 const header='<div class="panel-head"><div><p class="sec">X3 TRAIN · WORKOUT PLAYER</p><h2>'+html(a.name)+'</h2></div><span class="model-tag">'+done+'/'+all+' logged'+(skipped?' · '+skipped+' skipped':'')+'</span></div><progress max="'+all+'" value="'+(done+skipped)+'" style="width:100%;accent-color:#ff7733" aria-label="Processed guided sets"></progress>';
 if(!n)return '<article class="card cali-guided">'+header+'<p>'+(skipped?'Sequence finished. Only logged sets count toward history and recovery.':'All sets logged. Save to add this workout to your recovery, history and XP.')+'</p>'+button('finish','Finish & save','','pri wide')+button('discard','Discard guided session')+'</article>';
 const e=by(n.id),phase=timer.phase,remaining=timerRemaining(),isClock=['prep','hold','rest'].includes(phase),suggest=guidedProgress(a,n,e);
 const upcoming=a.items.slice(n.index+1,n.index+4).map(s=>'<li>'+html(by(s.id).name)+' · '+s.target+' '+modeLabel(by(s.id))+'</li>').join('');
 const muscles=[e.m,...e.sec].map(m=>html(MUSCLES[m]?.n||m)).join(' · ');
 return '<article class="card cali-guided">'+header+'<div class="cali-grid"><div class="cali-timer'+(E.videos(e.id).length?' cali-stage':'')+'">'+stageVideo(e)+'<span class="cali-guide-mode" id="caliPhase">'+html(phase==='prep'?'Get ready':phase==='hold'?(e.mode==='timed'?'Work interval':'Hold'):phase==='rest'?'Recover':phase==='reps'?'Perform reps':phase==='done'?'Interval complete':'Ready')+(timer.paused?' · Paused':'')+'</span><h2>'+html(e.name)+'</h2><p class="mute">Movement '+(n.index+1)+' of '+a.items.length+' · Set '+(n.set+1)+' of '+n.sets+' · '+n.target+' '+modeLabel(e)+'</p><div id="caliClock" class="cali-clock" role="timer" aria-label="Guided timer">'+(isClock?String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0'):phase==='reps'?'REPS':phase==='done'?'00:00':'GO')+'</div><div class="cali-actions" style="justify-content:center">'+(phase==='ready'||phase==='done'?button('prepare',phase==='done'?'Repeat timer':'Start set','','pri'):phase==='rest'?button('skipRest','Skip rest','','pri')+button('extendRest','+30 sec'):phase==='prep'?button('skipPrep','Ready now','','pri'):'')+(isClock?button('pauseTimer',timer.paused?'Resume':'Pause'):'')+'</div><p class="small mute">Timer progress is saved on this device. No exercise is credited until you log it.</p><div class="train-upnext"><b>Up next</b>'+(upcoming?'<ol>'+upcoming+'</ol>':'<p class="mute small">Final movement</p>')+'</div></div><div class="cali-editor"><h3>Set details</h3>'+demo(e)+'<p>'+html(e.cue)+'</p><p class="mute small">Use stable equipment, a comfortable range and stop if you experience pain, dizziness or loss of control. The timer does not assess form.</p><p class="train-muscles"><b>Muscles:</b> '+muscles+' · '+(trainedWithin(e.m,7)?Math.round(readiness(e.m)*100)+'% estimated readiness':'No recent workload data')+'</p>'+button('muscles','Inspect 3D muscle recovery')+'<p class="train-progression"><b>Progression:</b> '+html(suggest.reason)+(suggest.target!==n.target?' Suggested '+suggest.target+' '+modeLabel(e)+'.':'')+'</p>'+(suggest.target!==n.target&&phase==='ready'&&n.set===0?button('applyProgress','Apply suggested target'):'')+'<label class="cali-field">Actual '+modeLabel(e)+' completed<input id="caliActual" type="number" min="1" max="'+(e.mode!=='reps'?180:60)+'" step="1" value="'+(e.mode==='reps'?n.target:'')+'" placeholder="Enter actual '+modeLabel(e)+'"></label><label class="cali-field">Effort<select id="caliEffort"><option value="ideal">Controlled / moderate</option><option value="easy">Easy</option><option value="hard">Hard</option></select></label><button type="button" class="pri" data-cali="logSet" '+(['prep','rest'].includes(phase)?'disabled':'')+'>Log completed set</button> '+button('skipSet','Skip set')+'</div></div><div class="cali-actions">'+button('finish','Finish & save logged sets')+button('discard','Discard guided session')+'</div></article>';
}
function openDraft(r,id=null){draft={name:r.name,items:clone(r.items)};editId=id;tab='builder';render();}
function configured(r){return E.validRoutine(r)&&!blockedItems(r).length;}
function start(r,scheduleId=null){
 if(active())return say('Finish or discard the active guided workout first.');
 if(S.active)return say('Finish or discard the classic workout first.');
 if(!E.validRoutine(r))return say('Build a valid routine before starting.');
 const blocked=blockedItems(r);if(blocked.length)return say('Adjust experience, equipment or exclusions before starting: '+blocked.join(', '));
 if(recoveryCheck(readRecovery()).status==='low'&&!confirm('Your recent check-in suggests low recovery. Consider rest or lighter activity. Continue only if you feel ready?'))return;
 const data=clone(profile());data.active={id:uid(),name:r.name,items:clone(r.items),startedAt:Date.now(),records:[],...(scheduleId?{scheduleId}:{}),gymId:activeGym().id};
 data.active.clock=T.clock(data.active);if(commit(data)){adoptTimer(data.active);say('Guided session saved. Begin when ready.');render();root.querySelector('.cali-guided')?.scrollIntoView({block:'start',behavior:'smooth'});return true;}return false;
}
function beginWork(a){const n=E.nextSet(a);if(!n)return;const e=by(n.id);if(e.mode!=='reps'){if(!setTimer('hold',n.target))return;}else if(!writeClock({...timer,phase:'reps',end:0,paused:0}))return;render();}
function saveDraft(){if(!E.validRoutine(draft))return say('Give your routine a name and at least one valid exercise.');const data=clone(profile()),id=editId||uid(),r={id,...clone(draft)};const pos=data.routines.findIndex(x=>x.id===id);if(pos>=0)data.routines[pos]=r;else data.routines.push(r);if(commit(data)){editId=id;say('Routine saved on this device.');render();}}
function schedule(){if(!E.validRoutine(draft))return say('Build a routine before scheduling.');const day=root.querySelector('#caliScheduleDate')?.value||selectedDate;if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return say('Select a valid calendar date.');const p=clone(profile());p.schedule.push({id:uid(),date:day,...clone(draft)});if(commit(p)){selectedDate=day;month=new Date(day+'T12:00:00');tab='calendar';say('Workout scheduled.');render();}}
root.addEventListener('input',e=>{if(e.target.id==='caliName')draft.name=e.target.value;});
root.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='caliGoal'||t.id==='caliDays'||t.id==='caliWeeks'||t.id==='caliStart'){if(t.id==='caliGoal')planner.goal=t.value;else if(t.id==='caliDays')planner.days=Number(t.value);else if(t.id==='caliWeeks')planner.weeks=Number(t.value);else planner.start=t.value||nextMonday();planner.preview=null;render();return;}
 if(t.matches&&t.matches('[data-cali-files]')){for(const f of t.files)music.local.push({title:f.name.replace(/\.[^.]+$/,''),src:URL.createObjectURL(f)});render();return;}
 if(t.id==='caliLevel'){opts.level=Number(t.value);render();}
 else if(t.id==='caliFocus'){opts.focus=t.value;}
 else if(t.id==='caliDuration'){opts.duration=Math.max(5,Math.min(60,Math.round(Number(t.value)||20)));t.value=opts.duration;}
 else if(t.id==='caliFilter'){filter=t.value;render();}
 else if(t.id==='caliScheduleDate'){selectedDate=t.value||today();}
 else if(t.dataset.equip){opts.equipment=t.checked?[...new Set([...opts.equipment,t.dataset.equip])]:opts.equipment.filter(e=>e!==t.dataset.equip);render();}
 else if(t.dataset.step){const s=draft.items[Number(t.dataset.index)];if(s){const n=Number(t.value);const trial={...s,[t.dataset.step]:n};if(E.validStep(trial)){Object.assign(s,trial);const el=root.querySelector('#caliEstimate');if(el)el.textContent='~'+E.minutes(draft.items)+' min';}else{t.value=s[t.dataset.step];say('Use a valid whole number within the allowed range.');}}}
});
root.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-cali]');if(!b||b.disabled)return;const {cali:act,id,index,dir}=b.dataset;let p=profile(),a=p.active;
 try{
 if(act==='previewPlan'){try{planner.preview=E.plan({goal:planner.goal,level:opts.level,days:planner.days,weeks:planner.weeks,start:planner.start,equipment:opts.equipment,duration:opts.duration});say(planner.preview.length?'Preview ready. Review the workouts, then add them to your calendar.':'No workouts fit these settings. Add equipment or lower the experience level.');}catch(err){say(err.message);}render();}
 else if(act==='discardPlan'){planner.preview=null;render();}
 else if(act==='addPlan'){addPlanNow(planner.preview,'Program added to your calendar.');}
 else if(act==='musicToggle'){if(music.playing){audio.pause();music.playing=false;render();}else if(audio.src){audio.play().then(()=>{music.playing=true;render();}).catch(()=>say('Press play to start the music.'));}else playTrack(Math.max(0,music.index));}
 else if(act==='musicNext')musicNext();
 else if(act==='musicPrev')playTrack(music.index-1);
 else if(act==='musicShuffle'){music.shuffle=!music.shuffle;render();}
 else if(act==='musicPlay')playTrack(Number(index));
 else if(act==='tab'){tab=b.dataset.tab;render();}
 else if(act==='generate'){const r=E.generate(prefs());if(!r.items.length)return say('No suitable exercises for these settings. Adjust the filters.');openDraft(r);say('Generated from your preferences and current logged readiness.');}
 else if(act==='warmup'||act==='cooldown'){const wanted=act==='warmup'?'Warm-up sequence':'Mobility wind-down';const program=E.programs.find(r=>r.name===wanted);const incoming=program.items.filter(s=>eligible(by(s.id)));if(!incoming.length)return say('No suitable exercises for the current restrictions.');if(draft.items.length+incoming.length>20)return say('Routine limit: 20 exercises.');draft.items=act==='warmup'?[...clone(incoming),...draft.items]:[...draft.items,...clone(incoming)];say(act==='warmup'?'Warm-up added before your workout.':'Stretching added after your workout.');render();}
 else if(act==='add'){const val=root.querySelector('#caliExercise')?.value,e=by(val);if(!e||!eligible(e))return say('Choose an available exercise.');if(draft.items.length>=20)return say('Routine limit: 20 exercises.');draft.items.push(E.step(val,2,e.target,60));render();}
 else if(act==='favorite'){const val=root.querySelector('#caliExercise')?.value;if(!by(val))return say('Choose an exercise first.');const data=clone(p);if(data.favorites.includes(val)){data.favorites=data.favorites.filter(x=>x!==val);if(commit(data))say('Favorite removed.');}else{data.favorites.push(val);if(commit(data))say('Exercise favorited. Generator will prioritize it.');}}
 else if(act==='remove'){draft.items.splice(Number(index),1);render();}
 else if(act==='move'){const i=Number(index),j=i+Number(dir);if(j>=0&&j<draft.items.length){[draft.items[i],draft.items[j]]=[draft.items[j],draft.items[i]];render();}}
 else if(act==='clear'){if(draft.items.length&&!confirm('Clear the current unsaved routine?'))return;draft={name:'My calisthenics session',items:[]};editId=null;render();}
 else if(act==='save')saveDraft();
 else if(act==='edit'){const r=p.routines.find(r=>r.id===id);if(r)openDraft(r,id);}
 else if(act==='deleteSaved'){if(!confirm('Delete this saved routine? Scheduled copies and history remain.'))return;const next=clone(p);next.routines=next.routines.filter(r=>r.id!==id);if(commit(next)){if(editId===id)editId=null;say('Routine deleted.');render();}}
 else if(act==='programToCalendar'){const r=E.programs[Number(index)];if(r){const date=planner.start||nextMonday();addPlanNow([{id:'prog-'+Date.now(),date,name:r.name,items:clone(r.items)}],'Added "'+r.name+'" to your calendar on '+dateLabel(date)+'. Change the start date in Build my calendar to add it on another day.');}}
 else if(act==='loadProgram'){const r=E.programs[Number(index)];if(r){openDraft(r);say('Customize or adjust your experience and available equipment before starting.');}}
 else if(act==='start')start(draft);
 else if(act==='startSaved'){const r=p.routines.find(r=>r.id===id);if(r)start(r);}
 else if(act==='schedule')schedule();
 else if(act==='startScheduled'){const r=p.schedule.find(r=>r.id===id);if(r){if(r.coachFocus){if(typeof window.forgeCoachScheduled==='function')window.forgeCoachScheduled(r);else say('Open COACH to recalculate this session.');}else start(r,id);}}
 else if(act==='removeSchedule'){const next=clone(p);next.schedule=next.schedule.filter(r=>r.id!==id);if(commit(next)){say('Scheduled routine removed.');render();}}
 else if(act==='day'){selectedDate=b.dataset.date;render();}
 else if(act==='month'){month=new Date(month.getFullYear(),month.getMonth()+Number(dir),1);render();}
 else if(act==='today'){selectedDate=today();month=new Date();render();}
 else if(act==='newScheduled'){tab='builder';render();root.querySelector('#caliScheduleDate')?.focus();}
 else if(!a)return;
 else if(act==='prepare'){if(setTimer('prep',5))render();}
 else if(act==='skipPrep')beginWork(a);
 else if(act==='skipRest'){if(writeClock(T.clock(a)))render();}
 else if(act==='extendRest'){if(writeClock(T.extend(timer)))render();}
 else if(act==='pauseTimer'){const value=root.querySelector('#caliActual')?.value,effort=root.querySelector('#caliEffort')?.value;if(writeClock(T.toggle(timer))){render();if(value!==undefined&&root.querySelector('#caliActual'))root.querySelector('#caliActual').value=value;if(effort&&root.querySelector('#caliEffort'))root.querySelector('#caliEffort').value=effort;}}
 else if(act==='applyProgress'){const n=E.nextSet(a);if(!n||n.set!==0||timer.phase!=='ready')return;const e=by(n.id),suggest=guidedProgress(a,n,e);if(suggest.target===n.target||!confirm('Change the target of this movement to '+suggest.target+' '+modeLabel(e)+'?'))return;const next=clone(p);next.active.items[n.index].target=suggest.target;if(commit(next)){say('Target updated for this movement.');render();}}
 else if(act==='muscles'){const n=E.nextSet(a);if(n){window.forgeNavigate('recovery');window.forgeAnatomy?.select(by(n.id).m);document.getElementById('anatomyCard')?.scrollIntoView({block:'start'});}}
 else if(act==='skipSet'){
  const n=E.nextSet(a);if(!n||!confirm('Skip this set without earning training credit?'))return;
  const next=clone(p);(next.active.skipped??=[]).push({index:n.index,set:n.set});next.active.clock=T.clock(next.active);
  if(commit(next)){adoptTimer(next.active);say('Set skipped. No workout credit added.');render();}
 }
 else if(act==='logSet'){
  const n=E.nextSet(a);if(!n||['prep','rest'].includes(timer.phase))return;const e=by(n.id),val=Number(root.querySelector('#caliActual')?.value),effort=root.querySelector('#caliEffort')?.value;
  if(!Number.isInteger(val)||val<1||val>(e.mode!=='reps'?180:60))return say('Record the actual whole-number reps or seconds performed.');
  const next=clone(p);next.active.records.push({index:n.index,set:n.set,value:val,effort,ts:Date.now()});
  next.active.clock=T.clock(next.active);if(E.nextSet(next.active))next.active.clock=T.begin(next.active.clock,'rest',n.rest);if(commit(next)){adoptTimer(next.active);say('Set logged on device.');render();}
 }
 else if(act==='finish'){
  if(!a.records.length)return say('Log at least one completed set before saving.');
  if(E.nextSet(a)&&!confirm('Finish now and save only completed sets?'))return;
  const rec=E.session(a,a.gymId||activeGym().id);if(a.scheduleId)rec.scheduleId=a.scheduleId;
  const next=clone(p);next.active=null;if(commit(next,rec)){adoptTimer(null);tab='skills';say('Workout saved to X3 history, XP and muscle recovery.');render();window.forgeShare?.('I just finished "'+a.name+'" on Project Superhuman X3: '+a.records.length+' sets logged. Train with me.');}
 }
 else if(act==='discard'){if(!confirm('Discard the guided session and its unsaved sets?'))return;const next=clone(p);next.active=null;if(commit(next)){adoptTimer(null);say('Guided session discarded.');render();}}
 }catch(error){say('Unable to complete the action: '+error.message);}
});
setInterval(()=>{
 const a=active();if(timerSaveBlocked||!a||!E.validActive(a)||timer.activeId!==a.id||timer.paused||!['prep','hold','rest'].includes(timer.phase))return;
 const rem=timerRemaining(),clock=root.querySelector('#caliClock');
 if(clock)clock.textContent=String(Math.floor(rem/60)).padStart(2,'0')+':'+String(rem%60).padStart(2,'0');
 if(rem>0)return;
 if(timer.phase==='prep')beginWork(a);
 else if(timer.phase==='hold'){const input=root.querySelector('#caliActual'),value=input?.value,effort=root.querySelector('#caliEffort')?.value;if(!writeClock({...timer,phase:'done',end:0,paused:0}))return;say('Work timer complete. Confirm the actual seconds you performed.');render();if(value!==undefined&&root.querySelector('#caliActual'))root.querySelector('#caliActual').value=value;if(effort&&root.querySelector('#caliEffort'))root.querySelector('#caliEffort').value=effort;}
 else if(timer.phase==='rest'){if(writeClock(T.clock(a))){say('Rest complete. Start the next set when ready.');render();}}
},250);
window.forgeCaliRender=render;
window.forgeOpenGuided=(r,config={})=>{
 if(!E.validRoutine(r))return say('Invalid routine.');
 if(Number.isInteger(config.level)&&config.level>=0&&config.level<=2)opts.level=config.level;
 if(Array.isArray(config.equipment))opts.equipment=[...new Set(['floor',...config.equipment.filter(k=>Object.hasOwn(E.equip,k))])];
 window.forgeNavigate('calisthenics');openDraft(r,r.id||null);
 if(config.start&&!active()&&!S.active)return start(r,config.scheduleId||null);else if(config.start)say('A workout is already active. Finish or discard it first.');return false;
};

if(E.validActive(active()))restoreTimer(active());if(location.hash==='#calisthenics')render();
})();
