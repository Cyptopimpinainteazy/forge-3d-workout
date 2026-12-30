'use strict';
const crypto=require('node:crypto');
// No raw workout data, health data or email addresses are stored in the arena.
const CHALLENGES=Object.freeze({
 checkin:{title:'Show up',description:'Check in for today.',xp:10},
 workout:{title:'Training mission',description:'Self-report a completed planned workout. Rest when needed.',xp:40},
 recovery:{title:'Recovery mission',description:'Self-report a recovery or mobility session.',xp:20}
});
const TEAM=Object.freeze({
 attendance:{title:'Together we rise',description:'Collect 8 daily check-ins across the family.',mission:'checkin',target:8,contributors:2,points:30},
 strength:{title:'United in training',description:'Collect 6 completed-workout claims across the family.',mission:'workout',target:6,contributors:2,points:50},
 restore:{title:'Recovery alliance',description:'Collect 4 recovery or mobility claims across the family.',mission:'recovery',target:4,contributors:2,points:30}
});
const REWARDS=Object.freeze({
 ember:{title:'Ember',description:'Founding athlete title',cost:50},
 vanguard:{title:'Vanguard',description:'Seasoned competitor title',cost:150},
 titan:{title:'Titan',description:'Elite family competitor title',cost:300},
 phoenix:{title:'Phoenix',description:'Legendary competitor title',cost:600}
});
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const error=(status,message)=>Object.assign(Error(message),{status});
const get=(db,sql,...args)=>db.prepare(sql).get(...args);
const all=(db,sql,...args)=>db.prepare(sql).all(...args);
const run=(db,sql,...args)=>db.prepare(sql).run(...args);
const cleanName=v=>typeof v==='string'&&v.trim().length>=2&&v.trim().length<=40&&!/[\p{Cc}\p{Cf}]/u.test(v)?v.trim().normalize('NFC'):null;
const utcDay=t=>new Date(t).toISOString().slice(0,10);
function dates(now){
 const d=new Date(now),today=utcDay(now),season=today.slice(0,7)+'-01';
 d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));const week=utcDay(d);
 d.setUTCDate(d.getUTCDate()+7);return {today,week,weekEnd:utcDay(d),season};
}
function initDominion(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS dominion_families(id TEXT PRIMARY KEY,name TEXT NOT NULL,visible INTEGER NOT NULL CHECK(visible IN (0,1)),invite_hash TEXT UNIQUE,created INTEGER NOT NULL,invite_expires INTEGER);
 CREATE TABLE IF NOT EXISTS dominion_members(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,family_id TEXT NOT NULL REFERENCES dominion_families(id) ON DELETE CASCADE,alias TEXT NOT NULL COLLATE NOCASE,role TEXT NOT NULL CHECK(role IN ('captain','member')),joined INTEGER NOT NULL,membership_key TEXT NOT NULL UNIQUE,UNIQUE(family_id,alias));
 CREATE UNIQUE INDEX IF NOT EXISTS dominion_captain ON dominion_members(family_id) WHERE role='captain';
 CREATE INDEX IF NOT EXISTS dominion_roster ON dominion_members(family_id);
 CREATE TABLE IF NOT EXISTS dominion_claims(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,day TEXT NOT NULL,challenge TEXT NOT NULL,family_id TEXT REFERENCES dominion_families(id) ON DELETE SET NULL,xp INTEGER NOT NULL CHECK(xp>0),created INTEGER NOT NULL,PRIMARY KEY(user_id,day,challenge));
 CREATE INDEX IF NOT EXISTS dominion_claims_family ON dominion_claims(family_id,day);
 CREATE TABLE IF NOT EXISTS dominion_unlocks(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,reward TEXT NOT NULL,cost INTEGER NOT NULL CHECK(cost>0),created INTEGER NOT NULL,PRIMARY KEY(user_id,reward));
 CREATE TABLE IF NOT EXISTS dominion_team_awards(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,week TEXT NOT NULL,challenge TEXT NOT NULL,family_id TEXT REFERENCES dominion_families(id) ON DELETE SET NULL,points INTEGER NOT NULL CHECK(points>0),created INTEGER NOT NULL,PRIMARY KEY(user_id,week,challenge));
 CREATE TABLE IF NOT EXISTS dominion_titles(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,reward TEXT NOT NULL,FOREIGN KEY(user_id,reward) REFERENCES dominion_unlocks(user_id,reward) ON DELETE CASCADE);
 `);
 // An earlier local prototype had this table but did not enforce expiry. Old codes are revoked by default.
 if(!all(db,"PRAGMA table_info(dominion_families)").some(c=>c.name==='invite_expires'))db.exec('ALTER TABLE dominion_families ADD COLUMN invite_expires INTEGER');
 if(!all(db,"PRAGMA table_info(dominion_members)").some(c=>c.name==='membership_key'))db.exec('ALTER TABLE dominion_members ADD COLUMN membership_key TEXT');
 for(const m of all(db,'SELECT user_id FROM dominion_members WHERE membership_key IS NULL'))run(db,'UPDATE dominion_members SET membership_key=? WHERE user_id=?',crypto.randomUUID(),m.user_id);
 db.exec('CREATE UNIQUE INDEX IF NOT EXISTS dominion_membership_key ON dominion_members(membership_key)');
}
function transaction(db,fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
const membership=(db,id)=>get(db,'SELECT m.*,f.name,f.visible,f.invite_expires FROM dominion_members m JOIN dominion_families f ON f.id=m.family_id WHERE m.user_id=?',id);
function captain(m){if(!m||m.role!=='captain')throw error(403,'Only the family captain can do that.');}
function wallet(db,id){
 const xp=get(db,'SELECT COALESCE(SUM(xp),0) n FROM dominion_claims WHERE user_id=?',id).n;
 const teamPoints=get(db,'SELECT COALESCE(SUM(points),0) n FROM dominion_team_awards WHERE user_id=?',id).n;
 const redeemed=all(db,'SELECT reward,cost FROM dominion_unlocks WHERE user_id=? ORDER BY created,reward',id);
 return {xp,teamPoints,balance:xp+teamPoints-redeemed.reduce((n,r)=>n+r.cost,0),unlocks:redeemed.map(r=>r.reward),title:get(db,'SELECT reward FROM dominion_titles WHERE user_id=?',id)?.reward||null};
}
function teamStatus(db,id,m,d){
 if(!m)return [];
 return Object.entries(TEAM).map(([key,c])=>{
  const tally=get(db,`SELECT COUNT(*) progress,COUNT(DISTINCT user_id) athletes,COALESCE(SUM(CASE WHEN user_id=? THEN 1 ELSE 0 END),0) mine FROM dominion_claims WHERE family_id=? AND challenge=? AND day>=? AND day<=?`,id,m.family_id,c.mission,d.week,d.today);
  const earned=!!get(db,'SELECT 1 FROM dominion_team_awards WHERE user_id=? AND week=? AND challenge=?',id,d.week,key);
  const complete=tally.progress>=c.target&&tally.athletes>=c.contributors;
  return {id:key,...c,progress:tally.progress,athletes:tally.athletes,mine:tally.mine,complete,earned,claimable:complete&&tally.mine>0&&!earned};
 });
}
function leaderboard(db,now,start){
 // Opaque aliases stay inside their roster; cross-family boards expose opt-in aggregate data only.
 return all(db,`SELECT f.name,
   (SELECT COALESCE(SUM(c.xp),0) FROM dominion_claims c WHERE c.family_id=f.id AND c.day>=? AND c.day<=?) xp,
   (SELECT COUNT(*) FROM dominion_members m WHERE m.family_id=f.id) members
   FROM dominion_families f WHERE f.visible=1 ORDER BY xp DESC,f.name COLLATE NOCASE,f.id LIMIT 50`,start,utcDay(now));
}
function dashboard(db,id,now){
 const d=dates(now),m=membership(db,id),w=wallet(db,id);
 const done=new Set(all(db,'SELECT challenge FROM dominion_claims WHERE user_id=? AND day=?',id,d.today).map(r=>r.challenge));
 const family=m?{id:m.family_id,membershipKey:m.membership_key,name:m.name,role:m.role,alias:m.alias,public:!!m.visible,inviteExpires:m.role==='captain'?m.invite_expires:null,members:all(db,`SELECT m.alias,m.role,m.membership_key membershipKey,t.reward title,
 COALESCE(SUM(CASE WHEN c.day>=? AND c.day<=? THEN c.xp ELSE 0 END),0) weeklyXp,
 COALESCE(SUM(CASE WHEN c.day>=? AND c.day<=? THEN c.xp ELSE 0 END),0) seasonXp,
 COALESCE(SUM(CASE WHEN c.day<=? THEN c.xp ELSE 0 END),0) lifetimeXp
 FROM dominion_members m LEFT JOIN dominion_claims c ON c.user_id=m.user_id AND c.family_id=m.family_id
 LEFT JOIN dominion_titles t ON t.user_id=m.user_id
 WHERE m.family_id=? GROUP BY m.user_id ORDER BY weeklyXp DESC,lifetimeXp DESC,m.alias COLLATE NOCASE`,d.week,d.today,d.season,d.today,d.today,m.family_id)}:null;
 const standings=leaderboard(db,now,d.week);
 return {...d,family,standings,boards:{weekly:standings,season:leaderboard(db,now,d.season),lifetime:leaderboard(db,now,'0000-01-01')},wallet:w,
  challenges:Object.entries(CHALLENGES).map(([id,c])=>({id,...c,claimed:done.has(id)})),
  team:teamStatus(db,id,m,d),
  rewards:Object.entries(REWARDS).map(([id,r])=>({id,...r,unlocked:w.unlocks.includes(id),equipped:w.title===id}))};
}
function revoke(db,fid){run(db,'UPDATE dominion_families SET invite_hash=NULL,invite_expires=NULL WHERE id=?',fid);}
function removeMembership(db,id){
 const m=membership(db,id);if(!m)return;
 run(db,'DELETE FROM dominion_members WHERE user_id=?',id);
 if(m.role==='captain'){
  const successor=get(db,'SELECT user_id FROM dominion_members WHERE family_id=? ORDER BY joined,user_id LIMIT 1',m.family_id);
  if(successor){run(db,"UPDATE dominion_members SET role='captain' WHERE user_id=?",successor.user_id);revoke(db,m.family_id);}
  else run(db,'DELETE FROM dominion_families WHERE id=?',m.family_id);
 }
}
function deleteAccount(db,id){transaction(db,()=>{removeMembership(db,id);run(db,'DELETE FROM users WHERE id=?',id);});}
function action(db,id,cmd,b,now){
 if(!b||typeof b!=='object'||Array.isArray(b))throw error(400,'Invalid request.');
 return transaction(db,()=>{
  const m=membership(db,id),d=dates(now);
  const scoped=['invite','revoke','visibility','remove','transfer','leave','claim','teamClaim'].includes(cmd);
  if(scoped&&(!m||b.expectedFamily!==m.family_id||b.expectedMembership!==m.membership_key||b.expectedRole!==m.role))throw error(409,'Family membership changed. Refresh before continuing.');
  if(cmd==='claim'&&b.expectedDay!==d.today)throw error(409,'The UTC day changed. Refresh and confirm today’s activity.');
  if(cmd==='teamClaim'&&b.expectedWeek!==d.week)throw error(409,'The UTC week changed. Refresh to see the current challenges.');
  if(cmd==='create'){
   if(m)throw error(409,'Leave your current family first.');
   const name=cleanName(b.name),alias=cleanName(b.alias);
   if(!name||!alias||typeof b.public!=='boolean')throw error(400,'Enter a family name, alias and visibility choice (2–40 characters).');
   const fid=crypto.randomUUID();
   run(db,'INSERT INTO dominion_families(id,name,visible,created) VALUES (?,?,?,?)',fid,name,b.public?1:0,now);
   run(db,'INSERT INTO dominion_members(user_id,family_id,alias,role,joined,membership_key) VALUES (?,?,?,?,?,?)',id,fid,alias,'captain',now,crypto.randomUUID());
   return {status:201,body:{ok:true}};
  }
  if(cmd==='join'){
   if(m)throw error(409,'Leave your current family first.');
   const alias=cleanName(b.alias);
   if(!alias||typeof b.code!=='string'||!/^[0-9a-f]{32}$/.test(b.code))throw error(400,'Enter a valid invite and alias.');
   const f=get(db,'SELECT id FROM dominion_families WHERE invite_hash=? AND invite_expires>?',digest(b.code),now);
   if(!f)throw error(404,'Invite not found or expired.');
   if(get(db,'SELECT COUNT(*) n FROM dominion_members WHERE family_id=?',f.id).n>=50)throw error(409,'Family is full.');
   if(get(db,'SELECT 1 FROM dominion_members WHERE family_id=? AND alias=?',f.id,alias))throw error(409,'That alias is already in use in this family.');
   run(db,'INSERT INTO dominion_members(user_id,family_id,alias,role,joined,membership_key) VALUES (?,?,?,?,?,?)',id,f.id,alias,'member',now,crypto.randomUUID());
   return {status:201,body:{ok:true}};
  }
  if(cmd==='invite'){captain(m);const code=crypto.randomBytes(16).toString('hex'),expires=now+7*86400000;run(db,'UPDATE dominion_families SET invite_hash=?,invite_expires=? WHERE id=?',digest(code),expires,m.family_id);return {status:200,body:{code,expires}};}
  if(cmd==='revoke'){captain(m);revoke(db,m.family_id);return {status:200,body:{ok:true}};}
  if(cmd==='visibility'){captain(m);if(typeof b.public!=='boolean')throw error(400,'Choose a visibility setting.');run(db,'UPDATE dominion_families SET visible=? WHERE id=?',b.public?1:0,m.family_id);return {status:200,body:{ok:true}};}
  if(cmd==='remove'||cmd==='transfer'){
   captain(m);const target=typeof b.memberKey==='string'&&b.memberKey.length===36&&get(db,'SELECT user_id,role FROM dominion_members WHERE family_id=? AND membership_key=?',m.family_id,b.memberKey);
   if(!target||target.role!=='member')throw error(404,'Member not found.');
   if(cmd==='remove')run(db,'DELETE FROM dominion_members WHERE user_id=?',target.user_id);
   else{run(db,"UPDATE dominion_members SET role='member' WHERE user_id=?",id);run(db,"UPDATE dominion_members SET role='captain' WHERE user_id=?",target.user_id);}
   revoke(db,m.family_id);return {status:200,body:{ok:true}};
  }
  if(cmd==='leave'){if(!m)throw error(409,'You are not in a family.');removeMembership(db,id);return {status:200,body:{ok:true}};}
  if(cmd==='claim'){
   if(typeof b.challenge!=='string'||!Object.hasOwn(CHALLENGES,b.challenge))throw error(400,'Unknown challenge.');
   if(!m)throw error(409,'Join a family first.');
   if(get(db,'SELECT 1 FROM dominion_claims WHERE user_id=? AND day=? AND challenge=?',id,d.today,b.challenge))throw error(409,'Challenge already recorded today.');
   const xp=CHALLENGES[b.challenge].xp;
   run(db,'INSERT INTO dominion_claims VALUES (?,?,?,?,?,?)',id,d.today,b.challenge,m.family_id,xp,now);
   return {status:200,body:{awarded:xp}};
  }
  if(cmd==='teamClaim'){
   if(typeof b.challenge!=='string'||!Object.hasOwn(TEAM,b.challenge))throw error(400,'Unknown team challenge.');
   if(!m)throw error(409,'Join a family first.');
   const c=teamStatus(db,id,m,d).find(x=>x.id===b.challenge);
   if(!c.claimable)throw error(409,c.earned?'Bonus already collected this week.':'Your family must complete the challenge and you must contribute first.');
   run(db,'INSERT INTO dominion_team_awards VALUES (?,?,?,?,?,?)',id,d.week,c.id,m.family_id,c.points,now);
   return {status:200,body:{awarded:c.points}};
  }
  if(cmd==='redeem'){
   if(typeof b.reward!=='string'||!Object.hasOwn(REWARDS,b.reward))throw error(400,'Unknown reward.');
   const w=wallet(db,id),cost=REWARDS[b.reward].cost;
   if(w.unlocks.includes(b.reward))throw error(409,'Reward already unlocked.');
   if(w.balance<cost)throw error(409,'Not enough reward points.');
   run(db,'INSERT INTO dominion_unlocks VALUES (?,?,?,?)',id,b.reward,cost,now);
   return {status:200,body:{ok:true}};
  }
  if(cmd==='equip'){
   if(b.reward===null){run(db,'DELETE FROM dominion_titles WHERE user_id=?',id);return {status:200,body:{ok:true}};}
   if(typeof b.reward!=='string'||!Object.hasOwn(REWARDS,b.reward)||!get(db,'SELECT 1 FROM dominion_unlocks WHERE user_id=? AND reward=?',id,b.reward))throw error(403,'Unlock this title first.');
   run(db,'INSERT INTO dominion_titles VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET reward=excluded.reward',id,b.reward);
   return {status:200,body:{ok:true}};
  }
  throw error(404,'Not found.');
 });
}
module.exports={initDominion,dashboard,action,deleteAccount,dates};
