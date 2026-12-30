/* Account-backed social competition; local training and offline scorecards stay independent. */
(()=>{
'use strict';
const host=document.getElementById('dominionHost'),h=esc;
if(!host)return;
let account=null,state=null,notice='',invite='',inviteExpiry=0,busy=false,period='weekly',boardPeriod='weekly',available=null,refreshPending=false,generation=0;
const periodName={weekly:'This week',season:'This month',lifetime:'Lifetime'};
const periodField={weekly:'weeklyXp',season:'seasonXp',lifetime:'lifetimeXp'};
const titleName=id=>state?.rewards.find(r=>r.id===id)?.title||'';
const resetInvite=()=>{invite='';inviteExpiry=0;};
async function api(path,method='GET',body){
 const r=await fetch('./api/'+path,{method,credentials:'same-origin',cache:'no-store',headers:{...(account?{'X-Forge-Account':account.id}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(!(r.headers.get('content-type')||'').includes('application/json'))throw Error('Online arena is unavailable in this build.');
 const data=await r.json();if(!r.ok)throw Object.assign(Error(data.error||'Arena request failed.'),{status:r.status});return data;
}
const action=(cmd,label,cls='',disabled=false)=>'<button type="button" data-dom="'+h(cmd)+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+h(label)+'</button>';
const status=()=>'<p id="dominionStatus" class="gen-status" role="status">'+h(notice)+'</p>';
const show=s=>{notice=s;const n=host.querySelector('#dominionStatus');if(n)n.textContent=s;};
function tabs(prefix,selected){
 return '<div class="gen-actions dom-period" role="group" aria-label="'+(prefix==='board'?'Standings period':'Roster ranking period')+'">'+Object.entries(periodName).map(([id,label])=>'<button type="button" data-dom="'+prefix+':'+id+'" aria-pressed="'+(selected===id)+'">'+label+'</button>').join('')+'</div>';
}
function install(next){
 state=next;if(!next?.family||next.family.role!=='captain'||next.family.inviteExpires!==inviteExpiry||inviteExpiry<=Date.now())resetInvite();
}
function render(){
 const head='<div class="panel-head dom-headline"><div><p class="sec">FORGE DOMINION · v4.2</p><h2>Family headquarters<span class="accent">.</span></h2></div>'+action('refresh','Refresh')+'</div>';
 if(!state){host.innerHTML='<article class="card dom-head">'+head+'<p class="mute">'+(available===false?'Online families require the optional FORGE account service. Your offline families below work independently.':account?'Loading your family headquarters…':'Create or join a training family, compete on the opt-in scoreboard, and earn cosmetic rewards.')+'</p><div class="gen-actions"><button data-go="account" class="pri">Account &amp; sign in</button></div>'+status()+'</article>';return;}
 const f=state.family,w=state.wallet;
 const hero='<article class="card dom-head">'+head+'<p class="mute">Train together. Earn points for daily missions and shared goals. Claims are self-reported; scores are server-calculated. No workout history, health data or email addresses are shared.</p><div class="dom-stats"><div><span>Career XP</span><b>'+w.xp.toLocaleString()+'</b></div><div><span>Reward points</span><b>'+w.balance.toLocaleString()+'</b></div><div><span>Equipped title</span><b>'+h(titleName(w.title)||'Athlete')+'</b></div></div><div class="dom-subhead"><span>'+h(f?f.name+' · '+f.alias:'No online family')+'</span><span>Week of '+h(state.week)+' (UTC)</span></div>'+status()+'</article>';
 const setup='<article class="card dom-card"><h3>Create a family</h3><form id="domCreate"><label class="gen-field">Family name<input name="name" minlength="2" maxlength="40" required placeholder="Iron Wolves"></label><label class="gen-field">Display alias<input name="alias" minlength="2" maxlength="40" required placeholder="Wolf"></label><label class="dom-check"><input name="visible" type="checkbox"> Opt in to public family standings (family name, total XP and member count only)</label><button class="pri" type="submit">Create online family</button></form></article><article class="card dom-card"><h3>Join a family</h3><p class="mute">Ask the captain for a private invitation. Codes expire after seven days.</p><form id="domJoin"><label class="gen-field">Invite code<input name="code" minlength="32" maxlength="32" required autocomplete="off" spellcheck="false"></label><label class="gen-field">Display alias<input name="alias" minlength="2" maxlength="40" required></label><button class="pri" type="submit">Join online family</button></form></article>';
 const captain=f?.role==='captain',others=f?.members.filter(m=>m.role==='member')||[];
 const manage=captain&&others.length?'<details class="dom-manage"><summary>Manage members</summary><label class="gen-field">Family member<select id="domMember">'+others.map(m=>'<option value="'+h(m.membershipKey)+'">'+h(m.alias)+'</option>').join('')+'</select></label><div class="gen-actions">'+action('remove','Remove member')+action('transfer','Transfer captain')+'</div><p class="mute small">Removing a member or transferring captaincy revokes the existing invitation.</p></details>':'';
 const roster=f?'<article class="card dom-card"><div class="panel-head"><h3>'+h(f.name)+'</h3><span class="model-tag">'+h(f.role)+'</span></div><p class="mute small">'+f.members.length+' / 50 athletes · '+(f.public?'Standings visible':'Private family')+'</p><div class="gen-actions">'+(captain?action('invite','Generate invite','pri')+action('revoke','Revoke invite','',!f.inviteExpires)+action('visibility',f.public?'Make standings private':'Opt in to standings'):'')+action('leave','Leave online family')+'</div>'+(invite?'<label class="gen-field">Last generated invitation (expires '+h(new Date(inviteExpiry).toISOString().slice(0,10))+' UTC)<input id="domInvite" readonly value="'+h(invite)+'"></label>'+action('copy','Copy invite'):'')+manage+tabs('roster',period)+'<div class="dom-ranks">'+f.members.slice().sort((a,b)=>b[periodField[period]]-a[periodField[period]]||a.alias.localeCompare(b.alias)).map((m,i)=>'<div class="dom-rank"><b>'+String(i+1).padStart(2,'0')+'</b><div><strong>'+h(m.alias)+(m.alias===f.alias?' (you)':'')+'</strong><small>'+h(m.role)+(m.title?' · '+h(titleName(m.title)):'')+'</small></div><strong>'+m[periodField[period]].toLocaleString()+' XP</strong></div>').join('')+'</div></article>':'';
 const daily='<article class="card dom-card"><div class="panel-head"><h3>Daily missions</h3><span class="model-tag">'+state.challenges.filter(c=>c.claimed).length+'/'+state.challenges.length+'</span></div><p class="mute small">Resets at midnight UTC. Train at your own pace. Claims are optional and self-reported.</p><div class="dom-list">'+state.challenges.map(c=>'<div class="dom-mission"><div><strong>'+h(c.title)+'</strong><p class="mute small">'+h(c.description)+'</p></div>'+action('claim:'+c.id,c.claimed?'Claimed':'+ '+c.xp+' XP',c.claimed?'':'pri',c.claimed||!f)+'</div>').join('')+'</div>'+(!f?'<p class="mute small">Join a family to claim missions.</p>':'')+'</article>';
 const team='<article class="card dom-card dom-team"><div class="panel-head"><h3>Team challenges</h3><span class="model-tag">Weekly</span></div><p class="mute small">Complete shared goals before '+h(state.weekEnd)+' 00:00 UTC. Every participating member can collect one bonus per challenge, per week. Recovery counts too.</p>'+(f?'<div class="dom-list">'+state.team.map(c=>'<section class="dom-goal '+(c.complete?'dom-goal-complete':'')+'"><div class="panel-head"><strong>'+h(c.title)+'</strong><span class="dom-goal-points">+'+c.points+' pts</span></div><p class="mute small">'+h(c.description)+'</p><progress max="'+c.target+'" value="'+Math.min(c.progress,c.target)+'" aria-label="'+h(c.title)+' progress"></progress><div class="dom-goal-meta"><span>'+c.progress+' / '+c.target+' claims</span><span>'+c.athletes+' / '+c.contributors+' contributors needed</span></div><div class="dom-goal-meta"><span>'+c.mine+' of your claims</span>'+action('teamClaim:'+c.id,c.earned?'Collected':c.claimable?'Collect bonus':c.complete?'Contribute to collect':'In progress',c.claimable?'pri':'',!c.claimable)+'</div></section>').join('')+'</div>':'<p class="mute">Join a family to build shared progress.</p>')+'</article>';
 const rankings=state.boards[boardPeriod];
 const board='<article class="card dom-card"><div class="panel-head"><h3>Family standings</h3><span class="model-tag">'+h(periodName[boardPeriod])+'</span></div><p class="mute small">Signed-in athletes see opted-in family totals only. Scores stay with the family in which the activity was recorded. Team bonuses do not inflate rankings.</p>'+tabs('board',boardPeriod)+'<div class="dom-ranks">'+(rankings.length?rankings.map((r,i)=>'<div class="dom-rank"><b>'+String(i+1).padStart(2,'0')+'</b><div><strong>'+h(r.name)+'</strong><small>'+r.members+' athletes</small></div><strong>'+r.xp.toLocaleString()+' XP</strong></div>').join(''):'<p class="mute">No families have opted in yet.</p>')+'</div></article>';
 const vault='<article class="card dom-card"><div class="panel-head"><h3>Reward vault</h3><span class="model-tag">'+w.balance+' points</span></div><p class="mute small">Career XP remains unchanged when spending points. Team bonus points: '+w.teamPoints+'. Cosmetic titles have no monetary value and cannot be transferred.</p><div class="dom-list">'+state.rewards.map(r=>'<div class="dom-mission"><div><strong>'+h(r.title)+'</strong><p class="mute small">'+h(r.description)+' · '+r.cost+' points</p></div>'+(r.unlocked?action('equip:'+r.id,r.equipped?'Equipped':'Equip title',r.equipped?'':'pri',r.equipped):action('redeem:'+r.id,'Unlock','pri',w.balance<r.cost))+'</div>').join('')+'</div>'+(w.title?action('unequip','Remove equipped title'):'')+'</article>';
 host.innerHTML=hero+'<div class="dom-grid">'+(f?team+roster+daily:setup+team+daily)+board+vault+'</div>';
}
// Always validate the ambient server session. Auth changes invalidate in-flight responses.
const familyContext=()=>state?.family?{expectedFamily:state.family.id,expectedMembership:state.family.membershipKey,expectedRole:state.family.role,expectedDay:state.today,expectedWeek:state.week}:{};
function clearIdentity(){generation++;resetInvite();state=null;account=null;period='weekly';boardPeriod='weekly';notice='';render();}
async function refresh(quiet=false){
 if(busy){if(!quiet)refreshPending=true;return;}busy=true;const epoch=generation;
 try{
  const s=await api('session');if(epoch!==generation)return;available=s.available===true;
  if(account?.id!==s.user?.id){account=s.user;state=null;resetInvite();period='weekly';boardPeriod='weekly';notice='';render();}
  account=s.user;const next=account?await api('dominion'):null;if(epoch!==generation)return;
  const changed=JSON.stringify(state)!==JSON.stringify(next);
  // Preserve input/focus on routine polling. Membership or scoring-period changes must re-render.
  const identityChanged=state?.family?.membershipKey!==next?.family?.membershipKey||state?.family?.role!==next?.family?.role||state?.today!==next?.today||state?.week!==next?.week;
  if(quiet&&changed&&!identityChanged&&state?.family?.inviteExpires===next?.family?.inviteExpires&&host.contains(document.activeElement)&&document.activeElement.matches('input,select,textarea'))return;
  if(changed||!quiet){install(next);if(!quiet)notice='';render();}
 }catch(e){if(epoch===generation){state=null;account=null;available=false;resetInvite();notice=e.message;render();}}
 finally{busy=false;if(refreshPending){refreshPending=false;refresh();}}
}
async function mutate(cmd,data,success){
 if(busy||!account)return;busy=true;const epoch=generation;
 const controls=Array.from(host.querySelectorAll('button,input,select')),disabled=controls.map(c=>c.disabled);controls.forEach(c=>c.disabled=true);
 try{const r=await api('dominion/'+cmd,'POST',{...data,...familyContext()});if(epoch!==generation)return;
  if(cmd==='invite'){invite=r.code;inviteExpiry=r.expires;}if(['leave','transfer','remove','revoke'].includes(cmd))resetInvite();
  const next=await api('dominion');if(epoch!==generation)return;install(next);notice=typeof success==='function'?success(r):success;render();
 }
 catch(e){if(epoch!==generation)return;if(e.status===401||e.status===409&&/account changed/i.test(e.message)){clearIdentity();notice='Account changed. Refresh or sign in again.';render();}else if(e.status===409&&/membership changed|UTC day changed|UTC week changed/i.test(e.message)){resetInvite();state=null;notice=e.message;render();refreshPending=true;}else show(e.message+' Refresh if your session or family has changed.');}
 finally{busy=false;controls.forEach((c,i)=>{if(c.isConnected)c.disabled=disabled[i];});if(refreshPending){refreshPending=false;refresh();}}
}
host.addEventListener('submit',e=>{
 if(!['domCreate','domJoin'].includes(e.target.id))return;e.preventDefault();if(busy)return;
 const fields=new FormData(e.target);
 if(e.target.id==='domCreate')mutate('create',{name:fields.get('name'),alias:fields.get('alias'),public:fields.get('visible')==='on'},'Online family created. Invite your teammates.');
 else mutate('join',{code:String(fields.get('code')).trim().toLowerCase(),alias:fields.get('alias')},'You joined the online family.');
});
host.addEventListener('click',async e=>{
 const b=e.target.closest('[data-dom]');if(!b||busy)return;
 const [cmd,id]=b.dataset.dom.split(':');if(cmd==='refresh'){refresh();return;}
 if(!state)return;
 if(cmd==='roster'||cmd==='board'){if(!Object.hasOwn(periodName,id))return;if(cmd==='roster')period=id;else boardPeriod=id;render();host.querySelector('[data-dom="'+cmd+':'+id+'"]')?.focus();return;}
 if(cmd==='copy'){const epoch=generation;try{const live=await api('session');if(epoch!==generation||live.user?.id!==account?.id){clearIdentity();refresh();return;}const fresh=await api('dominion');if(epoch!==generation)return;if(fresh.family?.membershipKey!==state?.family?.membershipKey||fresh.family?.role!=='captain'||fresh.family.inviteExpires!==inviteExpiry||inviteExpiry<=Date.now()){resetInvite();install(fresh);notice='Invitation changed. Generate a new one if needed.';render();return;}}catch{clearIdentity();refresh();return;}const input=host.querySelector('#domInvite');if(!input)return;input.select();try{await navigator.clipboard.writeText(invite);show('Invitation copied. Send it privately.');}catch{show('Select and copy the invitation manually.');}return;}
 if(cmd==='invite'){if(confirm('Generate a new private invite? Any previous invite will stop working.'))mutate('invite',{},'New seven-day invitation created.');return;}
 if(cmd==='revoke'){if(confirm('Revoke the current invitation? Existing members remain.'))mutate('revoke',{},'Invitation revoked.');return;}
 if(cmd==='visibility'){const visible=!state.family.public;if(!visible||confirm('Share only your family name, ranking XP and member count with signed-in athletes?'))mutate('visibility',{public:visible},visible?'Family is on the standings.':'Family is private.');return;}
 if(cmd==='leave'){if(confirm('Leave this online family? Personal points and titles remain. If you are captain, authority passes to another member.'))mutate('leave',{},'You left the family.');return;}
 if(cmd==='remove'||cmd==='transfer'){const memberKey=host.querySelector('#domMember')?.value,alias=state.family?.members.find(m=>m.membershipKey===memberKey)?.alias;if(memberKey&&alias&&confirm(cmd==='remove'?'Remove '+alias+' from your family? Existing invitation will be revoked.':'Transfer captaincy to '+alias+'? You will become a regular member.'))mutate(cmd,{memberKey},cmd==='remove'?'Member removed.':'Captaincy transferred.');return;}
 if(cmd==='claim'){const c=state.challenges.find(x=>x.id===id);if(c&&confirm('Confirm this daily mission is complete? This is a self-reported claim.'))mutate('claim',{challenge:id},r=>'Recorded +'+r.awarded+' XP.');return;}
 if(cmd==='teamClaim'){const c=state.team.find(x=>x.id===id);if(c?.claimable)mutate('teamClaim',{challenge:id},r=>'Team bonus collected: +'+r.awarded+' reward points.');return;}
 if(cmd==='redeem'){const r=state.rewards.find(x=>x.id===id);if(r&&confirm('Redeem '+r.cost+' reward points for '+r.title+'?'))mutate('redeem',{reward:id},'Cosmetic title unlocked.');return;}
 if(cmd==='equip'||cmd==='unequip')mutate('equip',{reward:cmd==='equip'?id:null},cmd==='equip'?'Title equipped.':'Title removed.');
});
window.forgeDominionRender=()=>refresh();
const authChange=()=>{clearIdentity();if(location.hash==='#arena')refresh();};
window.addEventListener('forge-account-changed',authChange);
window.addEventListener('storage',e=>{if(e.key==='forge.account-change.v1')authChange();});
window.addEventListener('focus',()=>{if(location.hash==='#arena')refresh(true);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&location.hash==='#arena')refresh(true);});
setInterval(()=>{if(location.hash==='#arena'&&!document.hidden)refresh(true);},30000);
render();if(location.hash==='#arena')refresh();
})();
