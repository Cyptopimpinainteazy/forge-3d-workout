// End-to-end checks for FORGE 3D, run in jsdom (no browser needed).
// Usage: cd tests && npm install && npm test
const fs=require('fs');
const {JSDOM,VirtualConsole}=require('jsdom');
const file=process.argv[2]||require('path').join(__dirname,'..','legacy','ux-overhaul','index.html');
const THREE_SRC=fs.readFileSync(__dirname+'/node_modules/three/build/three.min.js','utf8');
const ORBIT_SRC=fs.readFileSync(__dirname+'/node_modules/three/examples/js/controls/OrbitControls.js','utf8');
let html=fs.readFileSync(file,'utf8')
  .replace('<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>','<script>'+THREE_SRC+'</script>')
  .replace('<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"></script>','<script>'+ORBIT_SRC+'</script>')
  .replace(/<script type="module">[\s\S]*?<\/script>/,'');

let pass=0,fail=0;
const ok=(c,msg)=>{if(c){pass++;console.log('  ok  '+msg)}else{fail++;console.log('  FAIL '+msg)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[];

async function boot(store={},lang='en-US'){
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{ if(!/Not implemented|getContext/.test(String(e.message))) errors.push(e.message+' '+(e.detail||'')); });
  vc.on('error',e=>errors.push(String(e)));
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://forge.test/',virtualConsole:vc,
    beforeParse(w){
      Object.defineProperty(w.navigator,'language',{value:lang,configurable:true});
      for(const [k,v] of Object.entries(store)) w.localStorage.setItem(k,v);
      w.HTMLCanvasElement.prototype.getContext=function(){return {clearRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},measureText:()=>({width:40}),set fillStyle(v){},set strokeStyle(v){},set lineWidth(v){},set font(v){}}};
      w.addEventListener('error',e=>errors.push('window error: '+e.message));
      w.addEventListener('unhandledrejection',e=>errors.push('rejection: '+(e.reason&&e.reason.stack||e.reason)));
    }});
  await sleep(300);
  return dom;
}
const dump=dom=>{const o={};const ls=dom.window.localStorage;for(let i=0;i<ls.length;i++){const k=ls.key(i);o[k]=ls.getItem(k)}return o};
const click=(dom,el)=>{if(!el)throw new Error('missing element');el.dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true}))};
const q=(dom,s)=>dom.window.document.querySelector(s);
const qa=(dom,s)=>[...dom.window.document.querySelectorAll(s)];
const txt=(dom,s)=>(q(dom,s)||{}).textContent||'';
const modalBtn=(dom,label)=>qa(dom,'#mdAct button').find(b=>b.textContent===label);

(async()=>{
  console.log('1. First run, onboarding, US locale');
  let dom=await boot();
  let W=dom.window;
  ok(/could not start 3D|could not load here/.test(txt(dom,'#viewer')),'3D fallback message shows when WebGL is missing');
  ok(txt(dom,'#status')==='Saved on this device','status says data is saved on this device');
  ok(q(dom,'#banner').hidden,'no scary "not signed in" banner');
  ok(/Let's build your first week/.test(txt(dom,'#sessionCard')),'onboarding card shows on Today');
  ok(q(dom,'[data-ob="unit"][data-val="lb"]').getAttribute('aria-pressed')==='true','US locale defaults to pounds');
  click(dom,q(dom,'[data-ob="goal"][data-val="strength"]'));
  click(dom,q(dom,'[data-ob="days"][data-val="3"]'));
  click(dom,q(dom,'[data-ob="gym"][data-val="full"]'));
  ok(q(dom,'[data-ob="days"][data-val="3"]').getAttribute('aria-pressed')==='true','tapping an answer marks it chosen');
  click(dom,q(dom,'[data-act="onboard"]'));
  await sleep(50);
  ok(/Next up/.test(txt(dom,'#sessionCard')),'plan built, Next up card shows');
  ok(/Full body/.test(txt(dom,'#sessionCard')),'3 days picks Full Body split');
  ok(/Target 45 lb/.test(txt(dom,'#sessionCard'))||/lb/.test(txt(dom,'#sessionCard')),'targets shown in lb');
  ok(txt(dom,'#toast').includes('Your week is ready'),'toast confirms the plan');
  const st1=dump(dom);
  ok(st1['forge3d:v1:plan']&&st1['forge3d:v1:profile'],'plan and profile saved to localStorage');
  ok(JSON.parse(st1['forge3d:v1:profile']).unit==='lb','profile stored in lb');
  ok(qa(dom,'#daySel option').length===3,'day picker lists 3 days');

  console.log('2. Run a session');
  click(dom,q(dom,'[data-act="start"]'));
  await sleep(20);
  ok(/Session in progress/.test(txt(dom,'#sessionCard')),'session started');
  ok(q(dom,'#nav [data-v="today"]').classList.contains('live'),'Today tab shows live dot');
  const firstW=q(dom,'.set input[data-f="w"]');
  const w0=+firstW.value;
  click(dom,q(dom,'[data-act="inc"][data-f="w"][data-i="0"][data-j="0"]'));
  ok(+q(dom,'.set input[data-f="w"]').value>w0,'+ button raises the weight');
  // change a work set weight and check propagation
  const s0=W.eval('S.active');
  const it0=s0.items[0]; const wj=it0.rows.findIndex(r=>r.type==='work');
  const inp=q(dom,'input[data-f="w"][data-i="0"][data-j="'+wj+'"]');
  const oldW=it0.rows[wj].w; inp.value=String(oldW+10); inp.dispatchEvent(new W.Event('change',{bubbles:true}));
  ok(W.eval('S.active').items[0].rows.filter(r=>r.type==='work').every(r=>r.w===oldW+10),'changing set 1 weight carries to later sets');
  // log every row, alternating efforts
  let guard=0;
  while(guard++<200){
    const nx=W.eval('nextRow(S.active)'); if(!nx) break;
    const [i,j]=nx;
    if(guard%3===0) click(dom,q(dom,'[data-act="eff"][data-i="'+i+'"][data-j="'+j+'"][data-e="easy"]'));
    click(dom,q(dom,'[data-act="log"][data-i="'+i+'"][data-j="'+j+'"]'));
    if(guard===1){ ok(!q(dom,'#restbar').hidden,'rest bar appears after logging a set'); ok(/next:/.test(txt(dom,'#rbLabel')),'rest bar names the next set'); }
  }
  ok(W.eval('nextRow(S.active)')===null,'all sets logged');
  ok(/All sets logged/.test(txt(dom,'#toast')),'toast prompts to finish');
  ok(/\d+\/\d+/.test(txt(dom,'#sessionCard')),'sets-done counter shows');
  click(dom,q(dom,'[data-act="finish"]'));
  await sleep(20);
  ok(/Nice work/.test(txt(dom,'#mdTitle')),'finish summary modal shows');
  ok(/XP earned/.test(txt(dom,'#mdBody')),'summary lists XP');
  click(dom,modalBtn(dom,'Done'));
  ok(q(dom,'#modal').hidden,'modal closes');
  ok(W.eval('S.sessions.length')===1,'session saved');
  ok(!dump(dom)['forge3d:v1:active'],'active session cleared from storage');
  ok(q(dom,'#restbar').hidden,'rest bar hidden after finish');

  console.log('3. Reload: recovery, overload and records use finished sessions');
  const store2=dump(dom); dom.window.close();
  dom=await boot(store2); W=dom.window;
  ok(W.eval('S.sessions.length')===1,'session loads back after reload');
  ok(W.eval('DONE.length')>0,'finished sets count toward recovery (was 0 before the fix)');
  ok(W.eval('readiness("quads")')<1,'quads show fatigue after a full-body day');
  ok(W.eval('trainedWithin("chest",7)'),'chest marked as trained');
  const exId=W.eval('S.sessions[0].items.find(i=>i.rows.some(r=>r.type==="work")&&byId(i.exId).eq!=="bodyweight").exId');
  ok(W.eval('bestE1("'+exId+'",S.sessions[0].gymId)')>0,'best e1RM found from history');
  const note=W.eval('recWeight(byId("'+exId+'"),activeGym(),3,6,false).note');
  ok(!/Starting weight/.test(note),'weight suggestion builds on history ('+note+')');
  click(dom,q(dom,'#nav [data-v="progress"]'));
  ok(/Best set/.test(txt(dom,'#prTable')),'personal records table filled');
  ok(W.location.hash==='#progress','URL hash follows the tab');
  ok(q(dom,'#nav [data-v="progress"]').getAttribute('aria-current')==='page','active tab marked for screen readers');
  click(dom,q(dom,'#nav [data-v="today"]'));
  ok(/Week 1 · day 2 of 3/.test(txt(dom,'#sessionCard')),'next day advanced');
  // choose a different day
  const ds=q(dom,'#daySel'); ds.value='2'; ds.dispatchEvent(new W.Event('change',{bubbles:true}));
  ok(/day 3 of 3/.test(txt(dom,'#sessionCard')),'day picker switches the next day');

  console.log('4. Second session for a PR');
  click(dom,q(dom,'[data-act="start"]'));
  const act=W.eval('S.active');
  for(const it of act.items) for(const r of it.rows){ if(r.type==='work'){ r.w=r.w+20; r.reps=8; } r.done=true; r.ts=Date.now(); r.effort='ideal'; }
  W.eval('renderActive($("sessionCard"))');
  click(dom,q(dom,'[data-act="finish"]')); await sleep(10);
  ok(/New personal records/.test(txt(dom,'#mdBody')),'summary lists new PRs');
  click(dom,modalBtn(dom,'Done'));

  console.log('5. Discard and remove flows use dialogs and undo');
  click(dom,q(dom,'[data-act="start"]'));
  const n0=W.eval('S.active.items.length');
  click(dom,q(dom,'[data-act="rmitem"][data-i="0"]'));
  ok(W.eval('S.active.items.length')===n0-1,'exercise removed');
  click(dom,qa(dom,'#toast button').find(b=>b.textContent==='Undo'));
  ok(W.eval('S.active.items.length')===n0,'undo restores it');
  click(dom,q(dom,'[data-act="swap"][data-i="0"]'));
  ok(/Swapped to|No other/.test(txt(dom,'#toast')),'swap gives feedback');
  click(dom,q(dom,'[data-act="discard"]')); await sleep(5);
  ok(/Discard this session/.test(txt(dom,'#mdTitle')),'discard asks first');
  click(dom,modalBtn(dom,'Cancel')); await sleep(5);
  ok(!!W.eval('S.active'),'cancel keeps the session');
  click(dom,q(dom,'[data-act="discard"]')); await sleep(5);
  click(dom,modalBtn(dom,'Discard')); await sleep(5);
  ok(!W.eval('S.active'),'confirm discards it');

  console.log('6. Gyms: editing keeps selection; plate calculator');
  click(dom,q(dom,'#nav [data-v="gyms"]'));
  const sel=q(dom,'#gymSel'); sel.value='home'; sel.dispatchEvent(new W.Event('change',{bubbles:true}));
  q(dom,'#gName').value='Garage';
  click(dom,q(dom,'#gSave'));
  ok(q(dom,'#gymSel').value==='home','gym being edited stays selected after Save (bug fix)');
  ok(W.eval('gymById("home").name')==='Garage','gym renamed');
  q(dom,'#pcTarget').value='225'; click(dom,q(dom,'#pcGo'));
  ok(/Each side: 2 × 45 lb/.test(txt(dom,'#pcOut')),'225 lb = two 45s a side ('+txt(dom,'#pcOut').slice(0,80)+')');
  ok(qa(dom,'#pcOut .pl').length===2,'plate picture drawn');
  q(dom,'#gPlates').value='nonsense'; click(dom,q(dom,'#gSave'));
  ok(/Write plates like/.test(txt(dom,'#toast')),'bad plate list is rejected with help');

  console.log('7. Switch to kg converts everything');
  click(dom,q(dom,'#nav [data-v="plan"]'));
  const before=W.eval('S.sessions[0].items[0].rows[0].w');
  const u=q(dom,'#g-unit'); u.value='kg'; u.dispatchEvent(new W.Event('change',{bubbles:true}));
  ok(W.eval('U()')==='kg','unit is kg');
  ok(W.eval('gymById("commercial").bar')===20,'45 lb bar became 20 kg');
  const after=W.eval('S.sessions[0].items[0].rows[0].w');
  ok(Math.abs(after-before/2.20462)<0.2,'history weights converted ('+before+' lb -> '+after+' kg)');
  ok(/kg/.test(W.eval('csvText()').split('\n')[0]),'CSV header uses kg');

  console.log('8. Plan form autosaves and shows hints');
  const sp=q(dom,'#g-split'); sp.value='custom'; sp.dispatchEvent(new W.Event('change',{bubbles:true}));
  ok(!q(dom,'#customWrap').hidden,'custom split box appears only for Custom');
  q(dom,'#g-custom').value='Push: chest, shoulders, tricep\nPull: back, bicep'; q(dom,'#g-custom').dispatchEvent(new W.Event('change',{bubbles:true}));
  ok(/2 custom days recognised/.test(txt(dom,'#splitHint')),'custom split parsed with friendly muscle names');
  ok(JSON.parse(dump(dom)['forge3d:v1:profile']).split==='custom','settings saved without tapping Generate');
  click(dom,q(dom,'#genBtn'));
  ok(W.eval('S.plan.days[0].name')==='Push','generated custom plan');
  q(dom,'#favSearch').value='curl'; q(dom,'#favSearch').dispatchEvent(new W.Event('input',{bubbles:true}));
  ok(qa(dom,'#g-favs label').filter(l=>!l.hidden).every(l=>/curl/i.test(l.textContent)),'favorite search filters the list');

  console.log('9. Import asks before replacing a plan');
  q(dom,'#imp').value='1. Barbell Squat 5x5\nLat Pulldown 3 sets of 10-12\nUnicorn press 3x8';
  click(dom,q(dom,'#impBtn')); await sleep(5);
  ok(/Replace your current plan/.test(txt(dom,'#mdTitle')),'import confirms first');
  click(dom,modalBtn(dom,'Replace plan')); await sleep(5);
  ok(W.eval('S.plan.days[0].items.length')===2,'imported 2 exercises');
  ok(/Skipped: Unicorn press/.test(txt(dom,'#impMsg')),'unknown lines listed');

  console.log('10. Log: delete and backup restore');
  click(dom,q(dom,'#nav [data-v="log"]'));
  ok(qa(dom,'#logTable details').length===2,'history lists 2 sessions as expandable rows');
  const backup=JSON.stringify({app:'forge3d',version:1,exported:Date.now(),profile:W.eval('S.profile'),plan:W.eval('S.plan'),sessions:W.eval('S.sessions')});
  click(dom,q(dom,'[data-act="sdel"]')); await sleep(5);
  click(dom,modalBtn(dom,'Delete')); await sleep(20);
  ok(W.eval('S.sessions.length')===1,'session deleted');
  ok(Object.keys(dump(dom)).filter(k=>k.startsWith('forge3d:v1:s-')).length===1,'deleted from storage too');
  W.restoreBackup(backup); await sleep(10);
  click(dom,modalBtn(dom,'Restore')); await sleep(50);
  ok(W.eval('S.sessions.length')===2,'backup restored');
  W.restoreBackup('{"hello":1}'); await sleep(5);
  ok(/not a FORGE 3D backup/.test(txt(dom,'#toast')),'bad backup file rejected');

  console.log('11. Legacy data (no unit field) stays in kg');
  dom.window.close();
  const legacyProfile={goal:'strength',level:'advanced',style:'traditional',days:4,dur:60,split:'ul',focus:[],exclude:[],inj:[],favs:[],variety:2,bw:80,bwLog:[{t:Date.now(),kg:80}],prog:{},custom:[],customSplit:'',gyms:[{id:'home',name:'Home gym',eq:['bodyweight','dumbbell','barbell'],bar:20,plates:'20x4, 10x2',dbInc:2,inc:2.5}],activeGym:'home'};
  const legacySession={id:'old1',date:Date.now()-3600e3,startedAt:Date.now()-3600e3,endedAt:Date.now()-1800e3,dayName:'Upper A',gymId:'home',items:[{exId:'barbell-bench-press',name:'Barbell Bench Press',m:'chest',sec:['front-delts','triceps'],rows:[{type:'work',w:80,reps:8,effort:'ideal',ts:Date.now()-3500e3}]}]};
  dom=await boot({'forge3d:v1:profile':JSON.stringify(legacyProfile),'forge3d:v1:s-old1':JSON.stringify(legacySession)},'en-US'); W=dom.window;
  ok(W.eval('U()')==='kg','legacy profile keeps kg even in a US browser');
  ok(/Build your training week/.test(txt(dom,'#sessionCard')),'existing user without a plan gets setup without the welcome');
  ok(W.eval('readiness("chest")')<1,'legacy session counts toward chest fatigue');
  click(dom,q(dom,'#nav [data-v="progress"]'));
  ok(/80 kg/.test(txt(dom,'#bwList')),'legacy bodyweight entry still shows');

  console.log('\nErrors captured: '+errors.length); errors.slice(0,10).forEach(e=>console.log('  '+e));
  console.log('\n'+pass+' passed, '+fail+' failed');
  process.exit(fail||errors.length?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
