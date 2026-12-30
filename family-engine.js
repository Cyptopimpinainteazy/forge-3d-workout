/* Local FORGE squads: portable invitation + scorecards, no server-side identity claims. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ForgeFamily=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function weekStart(d=new Date()){return dateKey(new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7)));}
const name=v=>typeof v==='string'&&v.trim().length>0&&v.length<=64;
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{8,100}$/.test(v);
const int=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v));
function counts(sessions,now=new Date()){
 const week=weekStart(now),today=dateKey(now),seen=new Set();let total=0,weekly=0,visits=0,weekVisits=0;const days=new Set();
 for(const s of sessions||[]){if(!s||!s.id||seen.has(s.id))continue;const d=new Date(s.startedAt??s.date);if(isNaN(d)||d>now)continue;seen.add(s.id);const n=(s.items||[]).reduce((v,item)=>v+(item.rows||[]).filter(r=>r.type==='work'&&r.done!==false&&Number.isFinite(r.reps)&&r.reps>0).length,0);if(!n)continue;total+=n;visits++;const key=dateKey(d);if(key>=week&&key<=today){weekly+=n;weekVisits++;days.add(key);}}
 return {total,weekly,visits,weekVisits,days:days.size,week};
}
function validCard(card){
 return card&&card.version===1&&id(card.familyId)&&id(card.memberId)&&name(card.member)&&day(card.week)&&int(card.total,10000000)&&int(card.weekly,1000000)&&card.weekly<=card.total&&int(card.visits,1000000)&&int(card.weekVisits,1000000)&&card.weekVisits<=card.visits&&int(card.days,7)&&card.days<=card.weekVisits&&Number.isFinite(card.updated)&&card.updated>0;
}
function validFamily(f){return f&&f.version===1&&id(f.familyId)&&name(f.familyName)&&id(f.memberId)&&name(f.member)&&['founder','member'].includes(f.role)&&Array.isArray(f.cards)&&f.cards.length<=100&&f.cards.every(c=>validCard(c)&&c.familyId===f.familyId&&c.memberId!==f.memberId)&&new Set(f.cards.map(c=>c.memberId)).size===f.cards.length;}
function create(familyName,member,ids){const f={version:1,familyId:ids.familyId,familyName:familyName.trim(),memberId:ids.memberId,member:member.trim(),role:'founder',cards:[]};if(!validFamily(f))throw Error('Enter a valid family and display name.');return f;}
const invite=f=>JSON.stringify({version:1,familyId:f.familyId,familyName:f.familyName});
function join(code,member,memberId){let i;try{i=JSON.parse(code);}catch{throw Error('Invalid family invitation.');}if(i?.version!==1||!id(i.familyId)||!name(i.familyName))throw Error('Invalid family invitation.');const f={version:1,familyId:i.familyId,familyName:i.familyName,memberId,member:member.trim(),role:'member',cards:[]};if(!validFamily(f))throw Error('Enter a display name.');return f;}
function card(f,sessions,now=new Date()){if(!validFamily(f))throw Error('Invalid family');return {version:1,familyId:f.familyId,memberId:f.memberId,member:f.member,...counts(sessions,now),updated:+now};}
function importCard(f,raw,now=new Date()){
 let c;try{c=JSON.parse(raw);}catch{throw Error('Invalid scorecard.');}
 if(!validCard(c)||c.familyId!==f.familyId||c.memberId===f.memberId||c.updated>+now+86400000)throw Error('Scorecard is invalid or belongs to another family.');
 const old=f.cards.find(x=>x.memberId===c.memberId);if(old&&old.updated>=c.updated)throw Error('This scorecard is not newer than the saved one.');
 if(!old&&f.cards.length>=100)throw Error('Family limit: 100 imported members.');
 return {...f,cards:[...f.cards.filter(x=>x.memberId!==c.memberId),c]};
}
function leaderboard(f,sessions,period='weekly',now=new Date()){
 const mine=card(f,sessions,now),week=mine.week;
 return [mine,...f.cards].map(c=>({memberId:c.memberId,member:c.member,own:c.memberId===f.memberId,score:10*(period==='weekly'?(c.week===week?c.weekly:0):c.total),sets:period==='weekly'?(c.week===week?c.weekly:0):c.total,visits:period==='weekly'?(c.week===week?c.weekVisits:0):c.visits,stale:period==='weekly'&&c.week!==week,updated:c.updated})).sort((a,b)=>b.score-a.score||b.visits-a.visits||a.member.localeCompare(b.member));
}
function rewards(s){return [['First mission',s.visits,1],['Iron habit',s.total,25],['Century sets',s.total,100],['Weekly rhythm',s.days,3],['XP Vanguard',s.total*10,1000]].map(([name,progress,target])=>({name,progress,target,earned:progress>=target}));}
function familyRewards(board){const sets=board.reduce((n,r)=>n+r.sets,0),visits=board.reduce((n,r)=>n+r.visits,0),members=board.filter(r=>r.sets>0).length;return [['Squad ignition',members,2],['Family force',sets,50],['Mission crew',visits,10],['Team ascension',sets*10,1000]].map(([name,progress,target])=>({name,progress,target,earned:progress>=target}));}
return {counts,validCard,validFamily,create,join,invite,card,importCard,leaderboard,rewards,familyRewards,weekStart};
});
