/* X3 4.0 presentation, routing and movement studio. Existing storage contracts remain unchanged. */
(() => {
  'use strict';
  const q=id=>document.getElementById(id);
  const move=(node,host)=>{if(node&&q(host))q(host).append(node);};
  move(q('nutMeal')?.closest('section'),'nutritionHost');
  move(q('visionExercise')?.closest('section'),'visionHost');
  move(document.querySelector('.photos')?.closest('section'),'bodyHost');
  q('todayDate').textContent=new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'}).format(new Date());
  const select=q('muscleSelect');
  select.append(new Option('Choose a muscle',''));
  for(const m of MIDS)select.append(new Option(MUSCLES[m].n,m));
  const inspect=m=>{if(!MUSCLES[m])return;if(window.forgeAnatomy)window.forgeAnatomy.select(m);else{showMuscle(m);select.value=m;}};
  select.addEventListener('change',()=>inspect(select.value));
  q('readyList').addEventListener('click',e=>{const a=e.target.closest('[data-muscle]');if(a)inspect(a.dataset.muscle);});
  for(const v of ['Front','Back'])q('view'+v).addEventListener('click',()=>{window.forgeAnatomy?.setView(v.toLowerCase());for(const w of ['Front','Back'])q('view'+w).setAttribute('aria-pressed',String(w===v));});
  q('zoomIn').onclick=()=>window.forgeAnatomy?.zoom(.12);
  q('zoomOut').onclick=()=>window.forgeAnatomy?.zoom(-.12);
  const valid=new Set(['today','training','recovery','progress','arena','plan','gyms','log','calisthenics','genesis','timed','account','train','coach','territory','affiliate']);
  let current='today';
  function navigate(view,opts={}){
    if(!valid.has(view))view='today';
    if(current==='training'&&view!=='training'){q('visionStop')?.click();pauseDemo();}
    if(view==='today'||view==='recovery')move(q('anatomyCard'),view==='today'?'commandAnatomy':'recoveryAnatomy');
    if(current==='territory'&&view!=='territory')window.forgeTerritoryLeave?.();
    current=view;
    document.querySelectorAll('.view').forEach(el=>el.classList.toggle('on',el.id==='v-'+view));
    const primary=['plan','gyms','calisthenics','timed','train'].includes(view)?'training':view==='log'?'progress':['genesis','account','coach'].includes(view)?'today':view;
    for(const button of q('nav').querySelectorAll('button')){const on=button.dataset.v===primary;button.classList.toggle('on',on);if(on)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');}
    if(view==='today'||view==='recovery'||view==='arena'||view==='training')renderToday();
    if(view==='calisthenics')window.forgeCaliRender?.();
    if(view==='arena'){window.forgeFamilyRender?.();window.forgeDominionRender?.();}
    if(view==='genesis')window.forgeGenesisRender?.();
    if(view==='timed')window.forgeTimedRender?.();
    if(view==='territory')window.forgeTerritoryShow?.();
    if(view==='train')window.forgeTrainRender?.();
    if(view==='coach')window.forgeCoachRender?.();
    if(view==='account')window.forgeAccountRender?.();
    if(view==='plan')renderPlan();
    if(view==='progress')renderProgress();
    if(view==='gyms')renderGyms();
    if(view==='log')renderLog();
    requestAnimationFrame(()=>{resize();if(view==='progress')drawChart();if(view==='training')drawDemo();});
    if(!opts.keepScroll)window.scrollTo({top:0,behavior:'instant'});
    if(opts.focus!==false){const heading=document.querySelector('#v-'+view+' .screen-heading h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
    if(opts.history!==false&&location.hash!=='#'+view)history.pushState(null,'','#'+view);
  }
  window.forgeNavigate=navigate;
  document.addEventListener('click',e=>{const b=e.target.closest('button[data-go]');if(b)navigate(b.dataset.go);});
  addEventListener('popstate',()=>navigate(location.hash.slice(1),{history:false}));
  q('missionBtn').onclick=()=>{if(S.profile.calisthenics?.active){navigate('calisthenics');return;}if(!S.active&&!S.plan){navigate('plan');return;}if(!S.active)startSession();navigate('training');};
  function refresh(){
    const st=superhumanStats(S.sessions);
    q('commandXp').textContent=st.xp.toLocaleString()+' XP recorded';
    q('commandSessions').textContent=S.sessions.length.toLocaleString()+' sessions logged';
    q('missionDetail').textContent=S.active?'Continue logging your sets and rest intervals.':S.plan?'Your next planned session is ready when you are.':'Set your goals and equipment to build your first training week.';
    q('trainingPlanPrompt').hidden=!!S.plan;
    if(S.profile.calisthenics?.active){q('missionText').textContent='Guided calisthenics session';q('missionDetail').textContent='Continue your saved session.';q('missionBtn').textContent='Resume workout';}
    const recovery=readRecovery();const result=recoveryCheck(recovery);
    q('checkTag').textContent=result.status==='normal'?'Logged':result.status==='low'?'Low-recovery flags':'Not logged';
    q('checkSummary').textContent=result.status==='normal'?'Check-in saved. No low-recovery flags reported.':result.status==='low'?'Check-in suggests taking it easier today.':'Record sleep, energy, soreness and stress.';
    let ar={};try{ar=JSON.parse(localStorage.getItem('forge.recovery.v1')||'{}')}catch{}
    const missions=arenaMissions(S.sessions,ar);q('dailyObjectives').replaceChildren();
    for(const m of missions){const row=document.createElement('div');row.className='objective'+(m.complete?' complete':'');const icon=document.createElement('i');icon.textContent=m.complete?'✓':'○';icon.setAttribute('aria-hidden','true');const label=document.createElement('span');label.textContent=m.name+' · '+Math.min(m.progress,m.target)+'/'+m.target;row.append(icon,label);q('dailyObjectives').append(row);}
    if(q('trainRecoveryResume'))q('trainRecoveryResume').hidden=!S.profile.calisthenics?.active;
    window.forgeAnatomy?.refresh();
    window.forgeGenesisRefresh?.();
  }
  window.forgeRefresh=refresh;
  // Contextual, locally drawn movement demos. These are schematic references, not coaching prescriptions.
  const canvas=q('demoCanvas'),ctx=canvas.getContext('2d');
  let playing=false,phase=0,last=0,raf=0;
  const cues={squat:'Reference: knee and hip flexion → upright position.',pushup:'Reference: elbow flexion → arm extension.',curl:'Reference: elbow flexion and extension.',hinge:'Reference: hip flexion with minimal knee movement.',press:'Reference: shoulder and elbow extension overhead.',row:'Reference: elbow moves back toward the torso.'};
  function segment(a,b,w=13,col='#a1a9ac'){ctx.strokeStyle='#0b0d0e';ctx.lineWidth=w+4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();}
  function joint(p,r=5,col='#ff8d49'){ctx.fillStyle=col;ctx.beginPath();ctx.arc(...p,r,0,Math.PI*2);ctx.fill();}
  const mix=(a,b,t)=>a+(b-a)*t;
  function drawDemo(){
    const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.strokeStyle='#87969a20';ctx.lineWidth=1;
    for(let x=20;x<w;x+=25){ctx.beginPath();ctx.moveTo(x,14);ctx.lineTo(x,h-28);ctx.stroke();}
    for(let y=20;y<h-15;y+=25){ctx.beginPath();ctx.moveTo(20,y);ctx.lineTo(w-20,y);ctx.stroke();}
    const m=q('demoMove').value,t=(1-Math.cos(phase*Math.PI*2))/2;
    let hip,shoulder,knee,ankle,elbow,wrist,head;
    if(m==='pushup'){
      ankle=[104,232];knee=[160,mix(209,227,t)];hip=[218,mix(184,218,t)];shoulder=[311,mix(136,203,t)];elbow=[mix(305,285,t),mix(185,218,t)];wrist=[326,239];head=[345,mix(123,182,t)];
    }else{
      ankle=[235,248];hip=[mix(222,169,m==='squat'?t:0),mix(145,196,m==='squat'?t:0)];knee=[mix(230,271,m==='squat'?t:0),mix(197,210,m==='squat'?t:0)];shoulder=[mix(218,253,m==='squat'?t:0),mix(76,151,m==='squat'?t:0)];
      if(m==='hinge'||m==='row'){hip=[mix(211,180,m==='hinge'?t:1),152];shoulder=[mix(216,260,m==='hinge'?t:1),mix(75,115,m==='hinge'?t:1)];knee=[245,199];}
      head=[shoulder[0]+(m==='row'||m==='hinge'?18:0),shoulder[1]-27];
      elbow=[shoulder[0]+12,shoulder[1]+49];wrist=[elbow[0]+12,elbow[1]+44];
      if(m==='curl')wrist=[elbow[0]+Math.sin(t*2.55)*46,elbow[1]+Math.cos(t*2.55)*46];
      if(m==='press'){elbow=[shoulder[0]+mix(32,3,t),shoulder[1]+mix(15,-33,t)];wrist=[elbow[0]+mix(15,1,t),elbow[1]-35];}
      if(m==='row'){elbow=[mix(260,215,t),mix(164,132,t)];wrist=[elbow[0]+mix(1,15,t),elbow[1]+43];}
      if(m==='squat'){elbow=[shoulder[0]+mix(10,35,t),shoulder[1]+mix(44,8,t)];wrist=[elbow[0]+mix(10,40,t),elbow[1]+mix(40,-9,t)];}
    }
    ctx.strokeStyle='#69757a';ctx.beginPath();ctx.moveTo(65,250);ctx.lineTo(375,250);ctx.stroke();
    segment(ankle,knee,12,'#7d8b90');segment(knee,hip,18,m==='squat'?'#f07536':'#a0a9ab');segment(hip,shoulder,24,m==='hinge'?'#f07536':'#687b84');segment(shoulder,elbow,12,['press','row'].includes(m)?'#f07536':'#adb6b9');segment(elbow,wrist,10,m==='curl'?'#f07536':'#adb6b9');segment(ankle,[ankle[0]+24,ankle[1]],10,'#9ca9ae');segment(shoulder,head,12,'#a0a9ab');joint(head,18,'#b0b7b9');[hip,knee,ankle,shoulder,elbow,wrist].forEach(p=>joint(p));
    ctx.fillStyle='#b4b9bb';ctx.font='11px system-ui';ctx.fillText('MOVEMENT REFERENCE',24,24);ctx.fillStyle='#ff914f';ctx.fillText(Math.round(t*100)+'%',377,24);
  }
  function step(now){if(!playing)return;const rate=Number(q('demoSpeed').value);if(last)phase=(phase+(now-last)/2800*rate)%1;last=now;drawDemo();raf=requestAnimationFrame(step);}
  function pauseDemo(){playing=false;cancelAnimationFrame(raf);q('demoPlay').textContent='Play demo';last=0;}
  q('demoPlay').onclick=()=>{if(playing){pauseDemo();return;}playing=true;q('demoPlay').textContent='Pause demo';raf=requestAnimationFrame(step);};
  q('demoReset').onclick=()=>{phase=0;pauseDemo();drawDemo();};
  q('demoMove').onchange=()=>{phase=0;q('demoCue').textContent=cues[q('demoMove').value];drawDemo();};
  q('demoCue').textContent=cues.squat;drawDemo();
  function demoKind(name) {
    const n=String(name).toLowerCase();
    if(/squat/.test(n))return 'squat';
    if(/push[ -]?up/.test(n))return 'pushup';
    if(/curl/.test(n)&&!/leg|hamstring|wrist/.test(n))return 'curl';
    if(/deadlift|good morning/.test(n))return 'hinge';
    if(/overhead press|shoulder press|military press/.test(n))return 'press';
    if(/bent.over row|barbell row|dumbbell row/.test(n))return 'row';
    return null;
  }
  window.forgeDemoButton=name=>{const kind=demoKind(name);return kind?'<button type="button" class="sm demo-link" data-demo="'+kind+'">Demo</button>':''};
  q('sessionCard').addEventListener('click',e=>{const b=e.target.closest('[data-demo]');if(!b)return;q('demoMove').value=b.dataset.demo;q('demoMove').dispatchEvent(new Event('change'));q('demoCanvas').scrollIntoView({block:'center',behavior:'smooth'});q('demoPlay').focus({preventScroll:true});if(!playing)q('demoPlay').click();});
  // The initial boot may finish before this file loads; refresh exercise demo links safely.
  renderSession();
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseDemo();});
  refresh();
  if(valid.has(location.hash.slice(1)))navigate(location.hash.slice(1),{history:false,focus:false});
})();
