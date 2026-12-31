/* X3 SHARE: one share sheet for workouts, goals and territory claims.
   Each platform pays once per day. Posting is not verified, so coins are simulated. */
(()=>{
'use strict';
const DAY_KEY='forge.share.v2', COINS_KEY='forge.coins.v1', REWARD=0.2;
const PLATFORMS=[['x','Post on X'],['facebook','Facebook'],['reddit','Reddit'],['copy','Copy link']];
const today=()=>new Date().toISOString().slice(0,10);
function read(k,fb){try{const v=JSON.parse(localStorage.getItem(k));return v??fb;}catch{return fb;}}
function dayState(){const d=read(DAY_KEY,null);return d&&d.day===today()?d:{day:today(),done:{}};}
function coins(){return Number(read(COINS_KEY,{total:0}).total)||0;}
function addCoins(n){const total=Math.round((coins()+n)*100)/100;try{localStorage.setItem(COINS_KEY,JSON.stringify({total}));}catch{}return total;}
function links(text){
 const url=location.href.split('#')[0],t=encodeURIComponent(text);
 return {
  x:'https://twitter.com/intent/tweet?text='+t+'&url='+encodeURIComponent(url),
  facebook:'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url),
  reddit:'https://www.reddit.com/submit?url='+encodeURIComponent(url)+'&title='+t,
  copy:null
 };
}
function sheet(){
 let el=document.getElementById('shareSheet');
 if(el)return el;
 el=document.createElement('div');
 el.id='shareSheet';el.className='share-sheet';el.setAttribute('role','dialog');el.setAttribute('aria-label','Share and earn coins');el.hidden=true;
 document.body.appendChild(el);
 el.addEventListener('click',e=>{
  const b=e.target.closest('[data-share-go]');
  if(b){go(b.dataset.shareGo);return;}
  if(e.target.closest('[data-share-close]'))el.hidden=true;
 });
 return el;
}
let current='';
function render(msg){
 const el=sheet(),done=dayState().done;
 el.innerHTML='<div class="share-card"><div class="share-head"><b>Share and earn</b><button type="button" data-share-close aria-label="Close share">×</button></div>'
  +'<p class="small mute">Each platform pays '+REWARD.toFixed(2)+' $X3 once per day (simulated). Posting is not checked.</p>'
  +'<div class="share-btns">'+PLATFORMS.map(([k,l])=>'<button type="button" data-share-go="'+k+'">'+l+(done[k]?' ✓':'')+'</button>').join('')+'</div>'
  +'<p class="share-msg" role="status">'+(msg||'')+'</p><p class="small mute">Coins: '+coins().toFixed(2)+' $X3</p></div>';
 el.hidden=false;
}
function go(platform){
 const url=links(current)[platform];
 if(platform==='copy'){
  const full=current+' '+location.href.split('#')[0];
  if(navigator.clipboard)navigator.clipboard.writeText(full).catch(()=>{});
 } else if(url){window.open(url,'_blank','noopener');}
 const state=dayState();
 if(state.done[platform]){render('Shared on '+platform+'. You already earned coins for '+platform+' today.');return;}
 state.done[platform]=true;
 try{localStorage.setItem(DAY_KEY,JSON.stringify(state));}catch{}
 addCoins(REWARD);
 render('Shared on '+platform+'. +'+REWARD.toFixed(2)+' $X3 earned.');
}
window.forgeShare=function(text){current=String(text||'');render('');};
window.forgeCoins=coins;
})();
