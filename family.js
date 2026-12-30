/* Private, portable family scoreboard. Imported contributions are explicitly self-reported. */
(()=>{
'use strict';
const E=ForgeFamily,host=document.getElementById('familyHost'),uid=()=>globalThis.crypto?.randomUUID?.()||'f-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
let period='weekly',notice='';
const family=()=>S.profile.forgeFamily||null;
const button=(action,label,cls='')=>'<button class="'+cls+'" type="button" data-family="'+action+'">'+esc(label)+'</button>';
function say(s){notice=s;const e=host.querySelector('#familyStatus');if(e)e.textContent=s;}
function commit(f){
 if(f!==null&&!E.validFamily(f))return say('Invalid family data.'),false;
 if(DB)return say('Family scorecards currently support on-device storage only.'),false;
 const before=S.profile.forgeFamily;if(f===null)delete S.profile.forgeFamily;else S.profile.forgeFamily=f;
 if(!persistLocal()){if(before===undefined)delete S.profile.forgeFamily;else S.profile.forgeFamily=before;return say('Storage failed. Previous data remains intact.'),false;}
 return true;
}
const badges=(items)=>'<div class="family-rewards">'+items.map(r=>'<div class="family-badge '+(r.earned?'earned':'')+'"><b>'+(r.earned?'✓ ':'')+esc(r.name)+'</b><progress max="'+r.target+'" value="'+Math.min(r.progress,r.target)+'" aria-label="'+esc(r.name)+'"></progress><span class="mute small">'+Math.min(r.progress,r.target).toLocaleString()+' / '+r.target.toLocaleString()+'</span></div>').join('')+'</div>';
function render(){
 if(!host)return;const f=family(),stats=E.counts(S.sessions);
 const rewards='<article class="card"><div class="panel-head"><h2>Reward vault</h2><span class="model-tag">'+(stats.total*10).toLocaleString()+' XP</span></div><p class="mute small">Rewards are achievement badges, not cash or transferable credits. Every completed working set earns 10 XP.</p>'+badges(E.rewards(stats))+'</article>';
 if(f&&!E.validFamily(f)){host.innerHTML='<article class="card"><h2>Family data needs attention</h2><p>Export your current data before restoring a backup.</p></article>'+rewards;return;}
 if(!f){host.innerHTML='<div class="family-grid"><article class="card"><p class="sec">TRAINING FAMILIES</p><h2>Build your crew</h2><p class="mute">Create a training family or join one using a shared invitation. Exchange scorecards to rank weekly and lifetime training contributions.</p><label class="cali-field">Your display name<input id="familyMember" maxlength="64" placeholder="Athlete name"></label><label class="cali-field" style="margin-top:8px">New family name<input id="familyName" maxlength="64" placeholder="Name your squad"></label><div class="cali-actions" style="margin-top:12px">'+button('create','Create family','pri')+'</div><details style="margin-top:14px"><summary>Join an existing family</summary><label class="cali-field">Invitation code<textarea id="familyInvite" rows="3"></textarea></label>'+button('join','Join family')+'</details><p class="mute small">Portable scorecards, no live accounts. Data stays on this device unless you choose to share a scorecard.</p><p id="familyStatus" class="cali-status" role="status">'+esc(notice)+'</p></article>'+rewards+'</div>';return;}
 const board=E.leaderboard(f,S.sessions,period);
 host.innerHTML='<div class="family-grid"><article class="card"><p class="sec">TRAINING FAMILY · '+(f.role==='founder'?'LOCAL FOUNDER':'MEMBER')+'</p><div class="panel-head"><h2>'+esc(f.familyName)+'</h2><span class="model-tag">'+board.length+(board.length===1?' member':' members')+'</span></div><p class="mute small">This offline family is separate from the account-backed DOMINION arena. Your results come from local logs; imported scorecards are unverified, self-reported contributions.</p><div class="cali-actions">'+button('invite','Copy invite','pri')+button('scorecard','Copy my scorecard')+button('leave','Leave family')+'</div><label class="cali-field" style="margin-top:10px">Invite / scorecard to share<textarea id="familyOut" readonly rows="3" placeholder="Copy an invitation or your scorecard"></textarea></label><label class="cali-field" style="margin-top:10px">Paste a member scorecard<textarea id="familyCard" rows="3" placeholder="Paste the complete scorecard"></textarea></label>'+button('import','Import scorecard','pri')+'<p id="familyStatus" role="status" class="cali-status">'+esc(notice)+'</p></article><article class="card"><div class="panel-head"><h2>Family leaderboard</h2><span class="model-tag">'+(period==='weekly'?'Week of '+E.weekStart():'Lifetime')+'</span></div><div class="cali-actions"><button data-family="period" data-period="weekly" aria-pressed="'+(period==='weekly')+'">This week</button><button data-family="period" data-period="lifetime" aria-pressed="'+(period==='lifetime')+'">Lifetime</button></div><div class="family-ranking">'+board.map((r,i)=>'<div class="family-rank"><strong class="family-position">'+(i+1)+'</strong><div><b>'+esc(r.member)+(r.own?' (you)':'')+'</b><p class="mute small">'+r.sets+' sets · '+r.visits+' sessions · '+(r.own?'Device log':r.stale?'Old scorecard':'Self-reported')+'</p></div><strong>'+r.score.toLocaleString()+' XP</strong>'+(!r.own?'<button type="button" class="sm" data-family="remove" data-id="'+esc(r.memberId)+'" aria-label="Remove '+esc(r.member)+'">×</button>':'')+'</div>').join('')+'</div><h3>Weekly family goals</h3>'+badges(E.familyRewards(E.leaderboard(f,S.sessions,'weekly')))+'</article></div>'+rewards;
}
async function share(text){const target=host.querySelector('#familyOut');target.value=text;target.select();try{await navigator.clipboard.writeText(text);say('Copied. Share it with your training family.');}catch{say('Select and copy the text to share it manually.');}}
host.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-family]');if(!b)return;const a=b.dataset.family,f=family();
 try{
 if(a==='create'){const member=host.querySelector('#familyMember').value,group=host.querySelector('#familyName').value;const next=E.create(group,member,{familyId:uid(),memberId:uid()});if(commit(next)){say('Family created on this device. Share the invitation.');render();}}
 else if(a==='join'){const member=host.querySelector('#familyMember').value,code=host.querySelector('#familyInvite').value;const next=E.join(code,member,uid());if(commit(next)){say('Joined locally. Share your scorecard with the family.');render();}}
 else if(!f)return;
 else if(a==='invite')await share(E.invite(f));
 else if(a==='scorecard')await share(JSON.stringify(E.card(f,S.sessions)));
 else if(a==='import'){const next=E.importCard(f,host.querySelector('#familyCard').value);if(commit(next)){say('Scorecard imported. Rankings updated.');render();}}
 else if(a==='period'){period=b.dataset.period;render();}
 else if(a==='remove'){const next={...f,cards:f.cards.filter(c=>c.memberId!==b.dataset.id)};if(commit(next)){say('Local scorecard removed.');render();}}
 else if(a==='leave'){if(!confirm('Leave this family and remove its imported scorecards from this device? Your workouts and XP remain.'))return;if(commit(null)){say('Family left. Your personal training history is unchanged.');render();}}
 }catch(error){say(error.message);}
});
window.forgeFamilyRender=render;
render();
})();
