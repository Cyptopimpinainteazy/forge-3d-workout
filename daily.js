/* X3 DAILY: weigh-in goal, scale photo, water log and daily/weekly saying on the Evolution page.
   Weigh-ins use the existing bodyweight log (S.profile.bwLog, synced when signed in).
   Scale photos, water counts and the goal date are kept on this device only. */
(()=>{
'use strict';
const KEY='forge.daily.v1', PHOTO_KEY='forge.scale.v1';
const SAYINGS=[
 'Small reps, repeated, become strength.',
 'Showing up is most of the training.',
 'Progress is measured in weeks, not single days.',
 'Rest is part of the program.',
 'Keep the form honest and the numbers follow.',
 'Consistency beats intensity you cannot repeat.',
 'Your only real competition is last week\u2019s version.',
 'Water first, then the work.',
 'Log the truth, even on the days it is hard to read.',
 'Good days build the habit; ordinary days keep it.',
 'Strong is built one quiet session at a time.',
 'Watch the trend, not the fluctuation.',
 'You do not have to feel ready to begin.',
 'Be patient with the scale and persistent with the plan.'
];
let message='';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
function load(){try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return {goal:x.goal||null,waterGoal:Number.isInteger(x.waterGoal)?x.waterGoal:8,water:x.water&&typeof x.water==='object'?x.water:{}};}catch{return {goal:null,waterGoal:8,water:{}};}}
function save(next){try{localStorage.setItem(KEY,JSON.stringify(next));return true;}catch{message='Storage unavailable; change not saved.';return false;}}
function photos(){try{const x=JSON.parse(localStorage.getItem(PHOTO_KEY)||'{}');return x&&typeof x==='object'?x:{};}catch{return {};}}
function savePhotos(map){try{localStorage.setItem(PHOTO_KEY,JSON.stringify(map));return true;}catch{message='Photo not saved: device storage is full. Remove older photos or skip the photo.';return false;}}
function isoWeek(d){const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const day=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-day);const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y0)/86400000+1)/7);}
function dayOfYear(d){return Math.floor((d-new Date(d.getFullYear(),0,0))/86400000);}
function shrink(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const s=Math.min(1,900/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',0.8));};img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('Could not read that image.'));};img.src=url;});}

function goalBlock(d,log){
 if(!d.goal)return '<p class="mute small">Set a goal weight and date to see progress. Weigh-ins are saved to your bodyweight log.</p>';
 if(!log.length)return '<p class="mute small">Log your first weigh-in to start tracking toward '+esc(d.goal.kg)+' kg by '+esc(d.goal.date)+'.</p>';
 const start=log[0].kg,cur=log.at(-1).kg,goal=d.goal.kg,span=start-goal;
 const pct=span!==0?Math.max(0,Math.min(100,Math.round((start-cur)/span*100))):100;
 const left=Math.round((cur-goal)*10)/10;
 const days=Math.ceil((new Date(d.goal.date+'T12:00:00')-new Date())/86400000);
 const status=Math.abs(left)<=0.05?'Goal reached.':(left>0?left+' kg to go':Math.abs(left)+' kg past the goal');
 return '<div class="daily-goal"><div class="daily-bar" role="progressbar" aria-label="Progress toward goal weight" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><span style="width:'+pct+'%"></span></div><p class="small"><strong>'+esc(status)+'</strong> · now '+esc(cur)+' kg · goal '+esc(goal)+' kg by '+esc(d.goal.date)+(days>=0?' ('+days+' days left)':' (date passed)')+'</p></div>';
}
function waterBlock(d,today){
 const n=d.water[today]||0,goal=d.waterGoal;
 const dots=Array.from({length:Math.max(goal,n)},(_,i)=>'<span class="daily-cup'+(i<n?' on':'')+'" aria-hidden="true"></span>').join('');
 const week=Array.from({length:7},(_,i)=>{const x=new Date();x.setDate(x.getDate()-(6-i));return {k:key(x),c:d.water[key(x)]||0,lab:x.toLocaleDateString(undefined,{weekday:'short'})};});
 return '<p class="small"><strong>'+n+' of '+goal+' cups today</strong></p><div class="daily-cups">'+dots+'</div><div class="row" style="margin-top:8px"><button type="button" data-dy="cup-minus" aria-label="Remove a cup">−1 cup</button><button type="button" class="pri" data-dy="cup-plus">+1 cup</button><label class="small">Daily goal <select data-dy="goal">'+[4,6,8,10,12].map(v=>'<option value="'+v+'"'+(v===goal?' selected':'')+'>'+v+' cups</option>').join('')+'</select></label></div><p class="small mute" style="margin-top:8px">Last 7 days: '+week.map(w=>esc(w.lab)+' '+w.c).join(' · ')+'</p>';
}
function sayingBlock(){
 const now=new Date(),day=SAYINGS[dayOfYear(now)%SAYINGS.length],week=SAYINGS[(isoWeek(now)+3)%SAYINGS.length];
 return '<div class="daily-say"><p><span class="mute small">Today</span><br>'+esc(day)+'</p><p><span class="mute small">This week</span><br>'+esc(week)+'</p></div>';
}
function photoBlock(log){
 const map=photos(),rows=log.filter(r=>map[r.t]).slice(-6).reverse();
 const list=rows.length?'<div class="daily-photos">'+rows.map(r=>'<figure><img src="'+esc(map[r.t])+'" alt="Scale photo from '+esc(new Date(r.t).toLocaleDateString())+'"><figcaption class="small mute">'+esc(new Date(r.t).toLocaleDateString())+' · '+esc(r.kg)+' kg</figcaption></figure>').join('')+'</div>':'<p class="mute small">No scale photos yet.</p>';
 return list+'<p class="mute small">Scale photos stay on this device and are not included in synced records.</p>';
}
function render(){
 const host=document.querySelector('#v-progress .grid2');if(!host)return;
 let card=document.getElementById('dailyCard');
 if(!card){card=document.createElement('section');card.id='dailyCard';card.className='daily-wrap';card.setAttribute('aria-label','Daily goals');host.before(card);card.addEventListener('click',onClick);card.addEventListener('change',onChange);}
 const d=load(),log=(S.profile.bwLog||[]).slice().sort((a,b)=>a.t-b.t),today=key(new Date());
 card.innerHTML='<article class="card goal-rings-card"><h3>Goal rings</h3>'+goalRings(d,log,new Date())+'</article>'+'<article class="card"><h3>Weigh-in goal</h3>'+goalBlock(d,log)+'<form data-dy="weighin" class="daily-form"><label class="small">Weight (kg) <input name="kg" type="number" step="0.1" min="20" max="400" style="width:110px"></label><label class="small">Scale photo (optional) <input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label><button type="submit" class="pri">Log weigh-in</button>'+'</form>'+
 '<details><summary class="small">Set goal weight and date</summary><form data-dy="goal-form" class="daily-form"><label class="small">Goal weight (kg) <input name="kg" type="number" step="0.1" min="20" max="400" value="'+(d.goal?esc(d.goal.kg):'')+'" style="width:110px"></label><label class="small">Target date <input name="date" type="date" value="'+(d.goal?esc(d.goal.date):'')+'"></label><button type="submit">Save goal</button>'+(d.goal?' <button type="button" data-dy="goal-clear">Clear goal</button>':'')+'</form></details>'+
 '<p class="mute small">Weight changes from day to day. Look at the trend over weeks.</p>'+photoBlock(log)+'</article>'+
 '<article class="card"><h3>Water</h3>'+waterBlock(d,today)+'</article>'+
 '<article class="card"><h3>Today and this week</h3>'+sayingBlock()+'</article>'+
 '<p class="small" role="status" id="dailyStatus">'+esc(message)+'</p>';
}

/* ---- Goal rings: workouts, water and goal weight for day, week, month and year ---- */
const pct=(n,t)=>Math.max(0,Math.min(1,t>0?n/t:0));
const startOfDay=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const startOfWeek=d=>{const x=startOfDay(d),dow=(x.getDay()+6)%7;x.setDate(x.getDate()-dow);return x;};
const startOfMonth=d=>new Date(d.getFullYear(),d.getMonth(),1);
const startOfYear=d=>new Date(d.getFullYear(),0,1);
function daysBetween(a,b){return Math.round((startOfDay(b)-startOfDay(a))/86400000)+1;}
function waterTotal(d,from,to){let n=0;for(let x=startOfDay(from);x<=to;x=new Date(x.getFullYear(),x.getMonth(),x.getDate()+1))n+=d.water[key(x)]||0;return n;}
function ringSvg(p,label,color){
 const r=34,c=2*Math.PI*r,off=c*(1-p);
 return '<div class="goal-ring"><svg viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="'+r+'" class="goal-ring-track"/><circle cx="44" cy="44" r="'+r+'" class="goal-ring-fill" style="stroke:'+color+';stroke-dasharray:'+c.toFixed(1)+';stroke-dashoffset:'+off.toFixed(1)+'"/></svg><strong>'+Math.round(p*100)+'%</strong><span class="small mute">'+esc(label)+'</span></div>';
}
function bar(p,label,detail){
 return '<div class="goal-bar"><div class="row small"><span>'+esc(label)+'</span><span class="mute">'+Math.round(p*100)+'%'+(detail?' · '+esc(detail):'')+'</span></div><div class="goal-track"><i style="width:'+Math.round(p*100)+'%"></i></div></div>';
}
function goalRings(d,log,now){
 const days=Number(S.profile.genesis?.preferences?.days)||3;
 const sessions=(S.sessions||[]).map(s=>s.date||s.startedAt||s.endedAt||0);
 const count=from=>sessions.filter(t=>t>=from.getTime()&&t<=Date.now()+86400000).length;
 const water=d.waterGoal||8;
 const periods=[
  {name:'Daily',from:startOfDay(now),target:1,workTarget:1,waterP:pct(d.water[key(now)]||0,water),waterDetail:(d.water[key(now)]||0)+'/'+water+' cups',weight:false},
  {name:'Weekly',from:startOfWeek(now),target:days,workTarget:days,waterP:pct(waterTotal(d,startOfWeek(now),now),water*daysBetween(startOfWeek(now),now)),waterDetail:'this week',weight:false},
  {name:'Monthly',from:startOfMonth(now),target:Math.round(days*52/12),workTarget:Math.round(days*52/12),waterP:pct(waterTotal(d,startOfMonth(now),now),water*daysBetween(startOfMonth(now),now)),waterDetail:'this month',weight:false},
  {name:'Yearly',from:startOfYear(now),target:days*52,workTarget:days*52,weight:true}
 ];
 return '<div class="goal-rings">'+periods.map(p=>{
  const n=count(p.from),wp=pct(n,p.workTarget);
  let extra='';
  if(!p.weight)extra=bar(p.waterP,'Water',p.waterDetail);
  else{
   const yearLog=log.filter(x=>x.t>=p.from.getTime());
   if(d.goal&&yearLog.length>1){const first=yearLog[0].kg,last=yearLog[yearLog.length-1].kg,g=d.goal.kg;const span=first-g;const prog=span===0?1:(first-last)/span;extra=bar(pct(prog,1),'Goal weight',last+' kg → '+g+' kg');}
   else extra=bar(0,'Goal weight',d.goal?'log two weigh-ins':'set a goal');
  }
  return '<article class="goal-period"><h4>'+p.name+'</h4>'+ringSvg(wp,n+' / '+p.workTarget+' workouts','#ff5a36')+extra+'</article>';
 }).join('')+'</div>';
}
function onClick(e){
 const b=e.target.closest('[data-dy]');if(!b)return;const act=b.dataset.dy;
 if(act==='cup-plus'||act==='cup-minus'){const d=load(),t=key(new Date());const n=Math.max(0,(d.water[t]||0)+(act==='cup-plus'?1:-1));d.water[t]=Math.min(n,30);message='';if(save(d))render();}
 else if(act==='goal-clear'){const d=load();d.goal=null;message='Goal cleared.';if(save(d))render();}
}
function onChange(e){
 const t=e.target;
 if(t.dataset.dy==='goal'){const d=load();d.waterGoal=Number(t.value);message='';if(save(d))render();}
}
document.addEventListener('submit',async e=>{
 const f=e.target;if(!f.dataset||!f.dataset.dy)return;e.preventDefault();message='';
 if(f.dataset.dy==='goal-form'){
  const kg=Number(f.elements.kg.value),date=f.elements.date.value;
  if(!(kg>=20&&kg<=400)||!/^\d{4}-\d{2}-\d{2}$/.test(date)){message='Enter a goal weight between 20 and 400 kg and a target date.';return render();}
  const d=load();d.goal={kg:Math.round(kg*10)/10,date};if(save(d)){message='Goal saved.';window.forgeShare?.('My goal is '+d.goal.kg+' kg by '+d.goal.date+' on Project Superhuman X3. Following the plan.');}return render();
 }
 if(f.dataset.dy==='weighin'){
  const kg=Number(f.elements.kg.value);
  if(!(kg>=20&&kg<=400)){message='Enter a weight between 20 and 400 kg.';return render();}
  const file=f.elements.photo.files[0];
  let photo=null;
  if(file){try{photo=await shrink(file);}catch(err){message=err.message;return render();}}
  const t=Date.now(),rec={t,kg:Math.round(kg*10)/10};
  S.profile.bwLog=(S.profile.bwLog||[]).concat([rec]);S.profile.bw=rec.kg;
  if(photo){const map=photos();map[t]=photo;if(!savePhotos(map)){S.profile.bwLog=S.profile.bwLog.filter(r=>r!==rec);return render();}}
  saveDoc('profile',S.profile);
  message='Weigh-in logged.';window.forgeShare?.('Weigh-in: '+rec.kg+' kg on Project Superhuman X3. Tracking every week.');
  if(typeof renderProgress==='function')renderProgress();else render();
 }
});
// Keep the card current whenever the Evolution page redraws.
if(typeof renderProgress==='function'){const base=renderProgress;renderProgress=function(){base();render();};}
render();
})();
