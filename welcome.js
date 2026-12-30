/* Real product model, and anonymous aggregate first-party funnel events when a server is enabled. */
(()=>{
 const keys=['chest','front-delts','side-delts','rear-delts','traps','lats','lower-back','biceps','triceps','forearms','abs','glutes','quads','hamstrings','calves'];
 const host=document.getElementById('landingAthlete');
 try{const model=ForgeAnatomy.mount(host,{muscles:keys,names:Object.fromEntries(keys.map(k=>[k,{n:k.replace(/-/g,' ')}])),state:()=>({r:0,known:false,active:false}),select:()=>{}});
 for(const view of ['Front','Back'])document.getElementById('landing'+view).onclick=()=>{model.setView(view.toLowerCase());for(const v of ['Front','Back'])document.getElementById('landing'+v).setAttribute('aria-pressed',String(v===view));};}catch(e){host.textContent='Interactive model unavailable on this device. Open the app to use the muscle selector.';}
 function record(stage){try{fetch('./api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({stage}),keepalive:true,credentials:'omit'}).catch(()=>{});}catch{}}
 record('landing_view');
 document.addEventListener('click',e=>{const link=e.target.closest('[data-event]');if(link)record(link.dataset.event);});
})();
