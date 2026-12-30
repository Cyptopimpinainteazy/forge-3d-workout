/* Original dependency-free software 3D renderer. A schematic training model, not a clinical atlas. */
(() => {
  'use strict';
  const PI=Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rgb=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(t,0,1)));
  const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
  const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
  const mesh=[];
  function ell(id,x,y,z,rx,ry,rz,tilt=0,detail=14) {
    const points=[], n=detail, m=detail*2, c=Math.cos(tilt),s=Math.sin(tilt);
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const a=PI*i/n,b=2*PI*j/m;
      const u=rx*Math.sin(a)*Math.cos(b),v=ry*Math.cos(a),w=rz*Math.sin(a)*Math.sin(b);
      const nn=norm([u/(rx*rx),v/(ry*ry),w/(rz*rz)]);
      points.push({p:[x+c*u-s*v,y+s*u+c*v,z+w],n:[c*nn[0]-s*nn[1],s*nn[0]+c*nn[1],nn[2]]});
    }
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=i*(m+1)+j,b=a+m+1;
      mesh.push({id,verts:[points[a],points[a+1],points[b+1],points[b]]});
    }
  }
  // Body proportions and superficial muscle groups. Distinct muscle surfaces are clickable.
  ell(null,0,1.58,0,.115,.131,.099,0,16);
  ell(null,0,1.49,.012,.083,.067,.075);
  ell(null,0,1.42,0,.067,.085,.07);
  ell(null,0,1.218,-.006,.214,.246,.112);
  ell(null,0,1.045,-.002,.144,.168,.098);
  ell(null,0,.891,0,.17,.116,.118);
  ell('traps',0,1.348,-.078,.16,.105,.062);
  ell('lower-back',0,1.061,-.095,.103,.123,.039);
  for(const side of [-1,1]){
    const x=v=>v*side;
    ell('chest',x(.107),1.311,.083,.135,.101,.066,x(.09));
    ell('lats',x(.137),1.192,-.071,.104,.171,.055,x(-.31));
    ell('rear-delts',x(.218),1.344,-.052,.073,.092,.073,x(-.25));
    ell('front-delts',x(.221),1.355,.047,.079,.092,.076,x(.20));
    ell('side-delts',x(.265),1.33,.002,.065,.103,.076,x(.19));
    ell(null,x(.283),1.18,0,.052,.157,.049,x(.19));
    ell('biceps',x(.293),1.187,.03,.055,.122,.056,x(.18));
    ell('triceps',x(.29),1.186,-.035,.051,.144,.052,x(.20));
    ell(null,x(.324),1.048,0,.045,.043,.044);
    ell('forearms',x(.344),.933,.004,.052,.129,.047,x(.16));
    ell(null,x(.359),.812,.004,.032,.044,.031);
    ell(null,x(.36),.749,.012,.038,.057,.026,x(.07));
    ell(null,x(.329),.771,.034,.013,.033,.014,x(-.27));
    for(let k=0;k<3;k++)ell('abs',x(.045),1.19-k*.069,.104,.052,.047,.042,x(-.04),12);
    ell('abs',x(.107),1.083,.061,.039,.118,.042,x(.21));
    ell('glutes',x(.085),.88,-.074,.107,.121,.082,x(.04));
    ell(null,x(.107),.702,.004,.077,.213,.075,x(-.08));
    ell('quads',x(.108),.702,.053,.083,.203,.061,x(-.08));
    ell('quads',x(.155),.715,.016,.052,.167,.058,x(-.06));
    ell('hamstrings',x(.11),.704,-.053,.069,.207,.062,x(-.07));
    ell(null,x(.12),.496,.013,.06,.053,.063);
    ell(null,x(.124),.296,.002,.048,.182,.045);
    ell('calves',x(.124),.353,-.034,.059,.14,.064,x(-.025));
    ell(null,x(.124),.108,.003,.034,.079,.033);
    ell(null,x(.124),.043,.061,.054,.042,.104,x(.025));
  }
  const BASE=[100,110,119], SKIN=[115,120,123], GREEN=[54,209,145], YELLOW=[255,187,69], RED=[252,72,53], ORANGE=[255,111,43];
  function mount(host,opts) {
    const canvas=document.createElement('canvas');
    canvas.className='anatomy-canvas';canvas.tabIndex=0;
    canvas.setAttribute('aria-label','Rotatable anatomy model. Left and right arrow keys rotate; use muscle selector to inspect.');
    host.append(canvas);
    const ctx=canvas.getContext('2d',{alpha:true}); if(!ctx)throw Error('Canvas unavailable');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width=0,height=0,ratio=1,yaw=0,target=0,pitch=0,zoom=1,selected=null,dirty=true,drag=null,hits=[],states={};
    function refresh(){states=Object.fromEntries(opts.muscles.map(m=>[m,opts.state(m)]));dirty=true;}
    function resize(){
      const w=host.clientWidth,h=host.clientHeight;
      if(!w||!h)return;
      const r=Math.min(devicePixelRatio||1,1.75);if(w===width&&h===height&&r===ratio)return;
      width=w;height=h;ratio=r;canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);dirty=true;
    }
    function rotate(v,c,s,cp,sp){const x=v[0]*c+v[2]*s,z=-v[0]*s+v[2]*c;return [x,v[1]*cp-z*sp,v[1]*sp+z*cp]}
    function draw(now){
      if(!width||!height)return;
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
      const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
      const scale=Math.min(height*.86/1.76,width*.78/.85)*zoom;
      const cx=width/2,cy=height*.49;
      const proj=p=>{const v=rotate([p[0],p[1]-.86,p[2]],c,s,cp,sp),persp=2.8/(2.8-v[2]);return [cx+v[0]*scale*persp,cy-v[1]*scale*persp,v[2]]};
      const floorY=cy+.88*scale;
      const glow=ctx.createRadialGradient(cx,floorY,0,cx,floorY,Math.min(width*.40,160));
      glow.addColorStop(0,'#e45f2529');glow.addColorStop(1,'#e45f2500');ctx.fillStyle=glow;
      ctx.save();ctx.translate(cx,floorY);ctx.scale(1,.26);ctx.beginPath();ctx.arc(0,0,Math.min(width*.40,160),0,PI*2);ctx.fill();ctx.restore();
      for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(cx,floorY,scale*(.32+i*.065),scale*(.065+i*.014),0,0,PI*2);ctx.strokeStyle=i===0?'#ff762e85':'#76808735';ctx.lineWidth=1;ctx.stroke();}
      const faces=[],light=norm([-.45,.7,.95]),rim=norm([.85,.1,-.45]);
      const colors=new Map();
      for(const m of opts.muscles){const st=states[m]||{};let col=st.known?(st.r<.5?rgb(RED,YELLOW,st.r*2):rgb(YELLOW,GREEN,(st.r-.5)*2)):BASE;
        if(st.active)col=rgb(col,ORANGE,.45+(reduced?.2:.22*(Math.sin(now/320)+1)/2));
        if(m===selected)col=rgb(col,ORANGE,.67);colors.set(m,col);}
      for(const face of mesh){
        const vertices=face.verts.map(v=>proj(v.p));
        const normal=norm(face.verts.reduce((n,v)=>n.map((a,i)=>a+v.n[i]),[0,0,0]));
        const n=rotate(normal,c,s,cp,sp);
        if(n[2]<-.08)continue;
        const depth=vertices.reduce((a,p)=>a+p[2],0)/4;
        const l=.42+.66*Math.max(0,dot(n,light))+.25*Math.max(0,dot(n,rim));
        let col=face.id?colors.get(face.id)||BASE:SKIN;const shade=col.map(v=>clamp(Math.round(v*l+4),0,255));
        faces.push({vertices,id:face.id,depth,fill:'rgb('+shade.join(',')+')'});
      }
      faces.sort((a,b)=>a.depth-b.depth);hits=faces;
      for(const f of faces){ctx.beginPath();f.vertices.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=f.fill;ctx.fill();ctx.strokeStyle=f.fill;ctx.lineWidth=.6;ctx.stroke();}
      // HUD axes and measurement marks are part of the schematic, not biometric readings.
      ctx.strokeStyle='#87939e35';ctx.fillStyle='#8c949e';ctx.font='10px system-ui';ctx.textAlign='left';
      const top=height*.13,bottom=height*.86,left=width*.075;
      ctx.beginPath();ctx.moveTo(left,top);ctx.lineTo(left,bottom);ctx.stroke();
      for(let i=0;i<=8;i++){const y=top+(bottom-top)*i/8;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(left+(i%2?5:11),y);ctx.stroke();}
      ctx.fillText('MODEL',left-5,top-9);
    }
    function contains(x,y,v){let inside=false;for(let i=0,j=v.length-1;i<v.length;j=i++){const a=v[i],b=v[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))inside=!inside;}return inside;}
    function select(m){selected=m;opts.select(m);dirty=true;}
    function tick(t){
      requestAnimationFrame(tick);
      if(!host.offsetParent)return;
      resize();
      const delta=target-yaw;if(Math.abs(delta)>.002){yaw+=reduced?delta:delta*.17;dirty=true;}
      if(dirty||(!reduced&&Object.values(states).some(s=>s.active)&&t-last>80)){draw(t);dirty=false;last=t;}
    }
    let last=0;
    canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw:target,pitch};canvas.setPointerCapture(e.pointerId)});
    canvas.addEventListener('pointermove',e=>{if(!drag)return;target=drag.yaw+(e.clientX-drag.x)*.012;pitch=clamp(drag.pitch+(e.clientY-drag.y)*.004,-.45,.45);dirty=true;});
    canvas.addEventListener('pointerup',e=>{if(!drag)return;const d=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);drag=null;if(d>6)return;const r=canvas.getBoundingClientRect();const f=[...hits].reverse().find(f=>contains(e.clientX-r.left,e.clientY-r.top,f.vertices));if(f?.id)select(f.id);});
    canvas.addEventListener('pointercancel',()=>{drag=null});
    canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();target+=(e.key==='ArrowLeft'?-.35:.35);dirty=true;}});
    const setView=v=>{const base=Math.round(target/(2*PI))*2*PI;target=base+(v==='back'?PI:0);pitch=0;dirty=true;};
    refresh();resize();requestAnimationFrame(tick);
    return {refresh,resize,setView,select,zoom:d=>{zoom=clamp(zoom+d,.8,1.45);dirty=true;},snapshot:()=>({yaw,pitch,zoom,selected,faces:hits.length})};
  }
  window.ForgeAnatomy={mount};
})();
