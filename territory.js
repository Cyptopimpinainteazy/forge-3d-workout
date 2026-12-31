/* X3 TERRITORY: GPS interval run that claims streets as a loop, with coins to collect and land that grows in value.
   Main app view (#v-territory). Rewards are simulated and have no monetary value. */
(()=>{
'use strict';
const STORAGE='forge.depin.v5', OLD_STORAGE='forge.depin.v4';
const LEAFLET_JS='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', LEAFLET_CSS='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
const TILES='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const COLORS=['#ff5a36','#3ddc84','#4cc9f0','#f72585','#ffd166','#b5179e'];
const COIN_VALUE=0.1, COIN_PICKUP_M=12, COIN_SPACING_M=20, MAX_COINS=60;
const WORKOUTS=[
 ['Burpees','burpee.mp4',0.5],['High knees','highknees.mp4',0.4],['Mountain climbers','climbers.mp4',0.4],['Walking lunges','lunges.mp4',0.5],
 ['Sprint form','sprint.mp4',0.3],['Recovery jog','recovery.mp4',0.2],['Hill sprint','hillsprint.mp4',0.6],['Jump squats','jumpsquat.mp4',0.5],
 ['Push-ups','pushup.mp4',0.4],['Skater jumps','skater.mp4',0.5],['Calf raises','calf.mp4',0.3],['Box jumps','boxjump.mp4',0.5],
 ['Plank','plank.mp4',0.4],['Arm circles','arms.mp4',0.2],['Couple run','couple-run.mp4',0.6],['Man burpees','man-burpee.mp4',0.5],
 ['Woman high knees','woman-highknees.mp4',0.4],['Couple lunges','couple-lunges.mp4',0.5],['Man sprint v2','man-sprint-v2.mp4',0.6],
 ['Woman high knees v2','woman-highknees-v2.mp4',0.4],['Man push-ups v2','man-pushup-v2.mp4',0.4],['Woman jump squats v2','woman-jumpsquat-v2.mp4',0.5]
].map(([name,file,reward])=>({name,file,reward}));
const $=id=>document.getElementById('tz-'+id);
const S={map:null,path:[],line:null,claims:[],coins:[],collected:[],watch:null,timer:null,address:null,current:null,loading:null,dist:0,color:COLORS[0],lastSpawn:null,reward:0};

function setStatus(text,html){const el=$('status');if(!el)return;if(html)el.innerHTML=html;else el.textContent=text;}
function loadLeaflet(){
 if(window.L)return Promise.resolve();
 if(S.loading)return S.loading;
 S.loading=new Promise((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href=LEAFLET_CSS;document.head.appendChild(css);
  const js=document.createElement('script');js.src=LEAFLET_JS;js.onload=resolve;js.onerror=()=>{S.loading=null;reject(new Error('The map library did not load. Check your connection and try again.'));};document.head.appendChild(js);
 });
 return S.loading;
}
async function show(){
 if(S.map){requestAnimationFrame(()=>S.map.invalidateSize());return;}
 try{await loadLeaflet();}catch(err){setStatus(err.message);return;}
 S.map=L.map($('map'),{zoomControl:false,attributionControl:true}).setView([39.7392,-104.9903],15);
 L.tileLayer(TILES,{maxZoom:19,subdomains:'abc',attribution:'&copy; OpenStreetMap contributors'}).addTo(S.map);
 L.control.zoom({position:'bottomright'}).addTo(S.map);
 $('videoSel').innerHTML='<option value="">Form demo…</option>'+WORKOUTS.map(w=>'<option value="'+w.file+'">'+w.name+'</option>').join('');
 buildColors();
 load();
 requestAnimationFrame(()=>S.map.invalidateSize());
}
function leave(){const v=$('demo');if(v)v.pause();}

/* ---- Your colour ---- */
function buildColors(){
 $('colors').innerHTML=COLORS.map(c=>'<button type="button" class="tz-swatch'+(c===S.color?' on':'')+'" data-color="'+c+'" style="background:'+c+'" aria-label="Territory colour '+c+'" aria-pressed="'+(c===S.color)+'"></button>').join('');
}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('#v-territory [data-color]');
 if(!b)return;
 S.color=b.dataset.color;buildColors();persist();setStatus('Your land colour is now set. New claims use it.');
});

/* ---- Demo video and interval prompt ---- */
function setDemo(file){
 const v=$('demo');
 if(!file){v.style.display='none';v.pause();return;}
 v.src=file;v.style.display='block';v.play().catch(()=>{});
 v.onerror=()=>{setStatus('Demo video unavailable. Continue only if you know the movement.');v.style.display='none';};
}
function showWorkout(){
 S.current=WORKOUTS[Math.floor(Math.random()*WORKOUTS.length)];
 $('promptText').textContent='Interval: '+S.current.name+' (+'+S.current.reward+' $X3)';
 $('prompt').style.display='block';
 $('videoSel').value=S.current.file;
 setDemo(S.current.file);
 if(navigator.vibrate)navigator.vibrate([100,50,100]);
}

/* ---- Geometry ---- */
function haversine(a,b){
 const R=6371000,p1=a.lat*Math.PI/180,p2=b.lat*Math.PI/180,dp=(b.lat-a.lat)*Math.PI/180,dl=(b.lng-a.lng)*Math.PI/180;
 const x=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;
 return 2*R*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
}
function shoelace(pts){let a=0;for(let i=0;i<pts.length;i++){const j=(i+1)%pts.length;a+=pts[i].lng*pts[j].lat-pts[j].lng*pts[i].lat;}return Math.abs(a)/2*111320*111320*Math.cos(pts[0].lat*Math.PI/180);}
function pointInPoly(p,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const xi=poly[i].lng,yi=poly[i].lat,xj=poly[j].lng,yj=poly[j].lat;if(((yi>p.lat)!==(yj>p.lat))&&(p.lng<(xj-xi)*(p.lat-yi)/(yj-yi)+xi))inside=!inside;}return inside;}
function segmentsIntersect(a,b,c,d){const ccw=(A,B,C)=>(C.lat-A.lat)*(B.lng-A.lng)>(B.lat-A.lat)*(C.lng-A.lng);return ccw(a,c,d)!==ccw(b,c,d)&&ccw(a,b,c)!==ccw(a,b,d);}
function collide(A,B){
 for(const p of A)if(pointInPoly(p,B))return true;
 for(const p of B)if(pointInPoly(p,A))return true;
 for(let i=0;i<A.length;i++){const a1=A[i],a2=A[(i+1)%A.length];for(let j=0;j<B.length;j++){if(segmentsIntersect(a1,a2,B[j],B[(j+1)%B.length]))return true;}}
 return false;
}
function offsetPoint(p,meters,bearing){
 const dLat=meters*Math.cos(bearing)/111320, dLng=meters*Math.sin(bearing)/(111320*Math.cos(p.lat*Math.PI/180));
 return {lat:p.lat+dLat,lng:p.lng+dLng};
}

/* ---- Coins ---- */
function spawnCoin(p){
 if(S.coins.length>=MAX_COINS)return;
 const c=offsetPoint(p,6+Math.random()*14,Math.random()*Math.PI*2);
 const marker=L.circleMarker([c.lat,c.lng],{radius:6,color:'#ffd166',fillColor:'#ffd166',fillOpacity:1,weight:2,className:'tz-coin'}).addTo(S.map);
 S.coins.push({pos:c,marker});
}
function collectNear(p){
 S.coins=S.coins.filter(c=>{
  if(haversine(c.pos,p)<COIN_PICKUP_M){S.map.removeLayer(c.marker);S.collected.push(c.pos);return false;}
  return true;
 });
 $('coins').textContent='Coins '+S.collected.length;
}
function clearCoins(){S.coins.forEach(c=>S.map.removeLayer(c.marker));S.coins=[];}

/* ---- Claims ---- */
function drawClaim(c){
 if(c.poly)S.map.removeLayer(c.poly);
 c.poly=L.polygon(c.pts,{className:'tz-claim tz-claim-ok',color:c.color,fillColor:c.color,fillOpacity:.25,weight:3}).addTo(S.map);
 c.poly.bindTooltip('Level '+c.level+' · worth '+c.value.toFixed(2)+' $X3',{sticky:true,className:'tz-tip'});
}
function load(){
 try{
  let data;
  const raw=localStorage.getItem(STORAGE);
  if(raw)data=JSON.parse(raw);
  else{const old=JSON.parse(localStorage.getItem(OLD_STORAGE)||'null');data=old?{claims:(old.claims||[]).map(pts=>({pts,color:COLORS[0],level:1,value:0,coins:0})),reward:old.reward||0}:{claims:[],reward:0};}
  if(data.color&&COLORS.includes(data.color))S.color=data.color;
  S.claims=(data.claims||[]).map(c=>({pts:c.pts,color:c.color||COLORS[0],level:c.level||1,value:c.value||0,coins:c.coins||0,poly:null}));
  S.claims.forEach(drawClaim);
  setReward(data.reward||0);
  buildColors();
 }catch(e){setReward(0);}
}
function persist(){
 localStorage.setItem(STORAGE,JSON.stringify({
  claims:S.claims.map(c=>({pts:c.pts,color:c.color,level:c.level,value:c.value,coins:c.coins})),
  reward:S.reward,color:S.color
 }));
}
function setReward(value){S.reward=value;$('reward').textContent=value.toFixed(2)+' simulated $X3';}
function addReward(amount){setReward(S.reward+amount);persist();}


function showShare(claim,gained){
 const area=Math.round(shoelace(claim.pts));
 window.forgeShare?.('I just claimed '+area+' m² on Project Superhuman X3 and earned '+gained.toFixed(2)+' $X3. Run your streets and take them back.');
}

/* ---- Buttons and GPS ---- */
function wire(){
 $('connect').onclick=async()=>{
  if(!window.ethereum){setStatus('No wallet found');return;}
  try{const accounts=await window.ethereum.request({method:'eth_requestAccounts'});S.address=accounts[0];$('wallet').textContent='Node: '+S.address.slice(0,6)+'…'+S.address.slice(-4);setStatus('Wallet connected.');}
  catch(e){setStatus('Connect rejected.');}
 };
 $('videoSel').onchange=()=>setDemo($('videoSel').value);
 $('done').onclick=()=>{if(S.current)addReward(S.current.reward);$('prompt').style.display='none';setStatus((S.current?S.current.name:'Interval')+' done.');S.current=null;};
 $('skip').onclick=()=>{$('prompt').style.display='none';S.current=null;setStatus('Interval skipped.');};
 $('start').onclick=()=>{
  if(!navigator.geolocation){setStatus('Location is required to run a loop.');return;}
  if(!S.map){setStatus('Map is still loading. Try again in a moment.');return;}
  S.path=[];S.dist=0;S.collected=[];clearCoins();$('coins').textContent='Coins 0';S.lastSpawn=null;
  if(S.line)S.map.removeLayer(S.line);
  setStatus('Running. Grab the coins, close the loop, and do the intervals.');
  clearInterval(S.timer);S.timer=setInterval(showWorkout,Number($('interval').value)*1000);
  if(S.watch)navigator.geolocation.clearWatch(S.watch);
  S.watch=navigator.geolocation.watchPosition(pos=>{
   const p={lat:pos.coords.latitude,lng:pos.coords.longitude};
   if(S.path.length)S.dist+=haversine(S.path[S.path.length-1],p);
   S.path.push(p);
   if(!S.lastSpawn||haversine(S.lastSpawn,p)>=COIN_SPACING_M){spawnCoin(p);S.lastSpawn=p;}
   collectNear(p);
   if(S.line)S.map.removeLayer(S.line);
   S.line=L.polyline(S.path,{className:'tz-route',color:'#ff7a4d',weight:5}).addTo(S.map);
   S.map.panTo(p);
  },e=>setStatus('Location: '+e.message),{enableHighAccuracy:true});
 };
 $('stop').onclick=()=>{
  if(S.watch)navigator.geolocation.clearWatch(S.watch);S.watch=null;
  clearInterval(S.timer);$('prompt').style.display='none';
  clearCoins();
  if(S.path.length<10){setStatus('Loop too small to claim.');return;}
  const first=S.path[0],last=S.path[S.path.length-1];
  if(haversine(first,last)>40)S.path.push({lat:first.lat,lng:first.lng});
  const taken=S.claims.filter(c=>collide(S.path,c.pts));
  const base=Math.max(0.1,shoelace(S.path)/10000);
  const inside=S.collected.filter(p=>pointInPoly(p,S.path)).length;
  const coinBonus=inside*COIN_VALUE;
  const levelBonus=taken.reduce((sum,c)=>sum+0.1*c.level,0);
  const gained=base+coinBonus+levelBonus;
  taken.forEach(c=>{c.level+=1;c.color=S.color;c.value=(c.value||0)+0.1*c.level;drawClaim(c);});
  const claim={pts:S.path,color:S.color,level:1,value:base+coinBonus,coins:inside,poly:null};
  S.claims.push(claim);drawClaim(claim);
  addReward(gained);
  S.collected=[];$('coins').textContent='Coins 0';
  const msg='+'+gained.toFixed(2)+' $X3'+(inside?' · '+inside+' coins':'')+(taken.length?' · took '+taken.length+' street'+(taken.length>1?'s':''):'');
  setStatus(null,taken.length?'<span class="tz-hit">Land taken. '+msg+'</span>':'<span class="tz-ok">Claimed. '+msg+'</span>');
  showShare(claim,gained);
 };
 $('sign').onclick=async()=>{
  if(!S.address){setStatus('Connect wallet first.');return;}
  if(!S.claims.length){setStatus('No claims to sign.');return;}
  const proof={address:S.address,timestamp:Date.now(),claims:S.claims.map(c=>({color:c.color,level:c.level,points:c.pts.map(p=>({lat:+p.lat.toFixed(6),lng:+p.lng.toFixed(6)}))})),reward:S.reward};
  try{
   const sig=await window.ethereum.request({method:'personal_sign',params:['X3 TERRITORY Claim\n'+JSON.stringify(proof),S.address]});
   proof.signature=sig;
   await offerFile('x3-signed-'+S.address.slice(2,8)+'.json',JSON.stringify(proof,null,2),'Proof signed and saved.');
  }catch(e){setStatus('Sign failed.');}
 };
 $('clear').onclick=()=>{
  if(S.line)S.map.removeLayer(S.line);
  S.claims.forEach(c=>{if(c.poly)S.map.removeLayer(c.poly);});
  clearCoins();
  S.claims=[];S.path=[];S.dist=0;S.collected=[];localStorage.removeItem(STORAGE);localStorage.removeItem(OLD_STORAGE);
  setReward(0);setDemo('');$('prompt').style.display='none';$('coins').textContent='Coins 0';setStatus('Cleared.');
 };
}
async function offerFile(name,text,done){
 if(!(window.claude&&window.claude.use)){const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus(done);return;}
 const dl=await window.claude.use('downloads');
 if(!dl){setStatus('Saving files is not available in this view.');return;}
 try{await dl.save({filename:name,data:text});setStatus(done);}
 catch(err){setStatus(err&&err.code==='declined'?'Save cancelled.':'Save unavailable: '+((err&&err.message)||'try again'));}
}
wire();
window.forgeTerritoryShow=show;
window.forgeTerritoryLeave=leave;
})();
