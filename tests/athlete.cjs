'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.resolve(__dirname,'../anatomy.js'),'utf8');
const mesh=JSON.parse(source.split('/* ATHLETE_DATA_BEGIN */')[1].split('/* ATHLETE_DATA_END */')[0]);
const muscles=['chest','front-delts','side-delts','rear-delts','traps','lats','lower-back','biceps','triceps','forearms','abs','glutes','quads','hamstrings','calves']; // match app contract
test('packed CC0 mesh contains all app muscles and valid indexed triangles',()=>{
  assert.equal(mesh.regions.length,18);
  assert.deepEqual(mesh.regions.filter(x=>!['skin','shorts','eye'].includes(x)),muscles);
  const b=Buffer.from(mesh.vertices,'base64'),i=Buffer.from(mesh.indices,'base64');
  assert.equal(b.length,mesh.vertexCount*18);assert.equal(i.length,mesh.triangleCount*6);
  const seen=new Set();
  for(let offset=0;offset<i.length;offset+=6){
    const ids=[0,2,4].map(q=>i.readUInt16LE(offset+q));
    assert.ok(ids.every(n=>n<mesh.vertexCount));
    const labels=ids.map(n=>b.readInt16LE(n*18+12));
    assert.equal(labels[0],labels[1]);assert.equal(labels[1],labels[2]);seen.add(labels[0]);
  }
  assert.equal(seen.size,mesh.regions.length);
  for(let offset=0;offset<b.length;offset+=18){
    assert.ok(b[offset+14]<mesh.regions.length&&b[offset+15]<mesh.regions.length);
    assert.equal(b[offset+16]+b[offset+17],255);
  }
  assert.ok(Buffer.byteLength(source)<5_000_000);
});
function fakeBrowser({webgl=true,reduced=true}={}){
  const canvases=[],queue=new Map(),callbacks=[],draws=[],paletteCalls=[];
  let nextFrame=0,readId=0,clock=0,gl;
  const constants=['VERTEX_SHADER','FRAGMENT_SHADER','COMPILE_STATUS','LINK_STATUS','ARRAY_BUFFER','ELEMENT_ARRAY_BUFFER','STATIC_DRAW','SHORT','UNSIGNED_BYTE','DEPTH_TEST','DITHER','COLOR_BUFFER_BIT','DEPTH_BUFFER_BIT','TRIANGLES','UNSIGNED_SHORT','FRAMEBUFFER','TEXTURE_2D','TEXTURE_MIN_FILTER','TEXTURE_MAG_FILTER','NEAREST','RGBA','COLOR_ATTACHMENT0','RENDERBUFFER','DEPTH_COMPONENT16','DEPTH_ATTACHMENT','FRAMEBUFFER_COMPLETE'];
  const api=Object.fromEntries(constants.map((k,i)=>[k,i+1]));
  let att=0;
  gl=new Proxy(api,{get(o,k){if(k in o)return o[k];return (...args)=>{
    if(k==='getShaderParameter'||k==='getProgramParameter')return true;
    if(k==='getAttribLocation')return att++;
    if(k==='getUniformLocation')return args[1];
    if(k==='checkFramebufferStatus')return api.FRAMEBUFFER_COMPLETE;
    if(k==='uniform3fv')paletteCalls.push([...args[1]]);
    if(k==='drawElements')draws.push(args);
    if(k==='readPixels'){args.at(-1).set([readId,0,0,readId?255:0]);}
    if(k.startsWith('create'))return {};
  };}});
  const ctx2d=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
  const host={clientWidth:390,clientHeight:365,offsetParent:{},children:[],append(...els){for(const e of els){this.children.push(e);e.remove=()=>{this.children=this.children.filter(x=>x!==e);};}}};
  const document={createElement(tag){let e={style:{},listeners:{},setAttribute(){},addEventListener(n,fn){this.listeners[n]=fn},getBoundingClientRect(){return {left:0,top:0,width:host.clientWidth,height:host.clientHeight}},setPointerCapture(){},getContext(type){if(type==='webgl')return webgl?gl:null;return ctx2d}};if(tag==='canvas')canvases.push(e);return e;}};
  const sandbox={window:{},document,devicePixelRatio:2,matchMedia:()=>({matches:reduced}),atob,Uint8Array,Float32Array,
    performance:{now:()=>clock},requestAnimationFrame:fn=>{queue.set(++nextFrame,fn);return nextFrame},cancelAnimationFrame:id=>queue.delete(id)};
  vm.runInNewContext(source,sandbox);
  const data={chest:{known:true,r:0},lats:{known:true,r:1},abs:{known:true,r:.5}};
  const model=sandbox.window.ForgeAnatomy.mount(host,{muscles,state:m=>data[m]??{},select:m=>callbacks.push(m)});
  const tick=(ms=16)=>{clock+=ms;const f=[...queue];queue.clear();for(const [,fn] of f)fn(clock);};
  const canvas=()=>host.children.find(x=>x.listeners.pointerdown);
  const tap=(id)=>{readId=id;const c=canvas();c.listeners.pointerdown({clientX:100,clientY:100,pointerId:1});c.listeners.pointerup({clientX:100,clientY:100});};
  return {model,tick,tap,host,canvas,callbacks,draws,paletteCalls,data};
}
const palette=(r,m)=>{const a=r.paletteCalls.at(-1),i=mesh.regions.indexOf(m)*3;return a.slice(i,i+3).map(v=>Math.round(v*255))};
test('WebGL controller retains API, state colors, idle draw budget and depth-pick dispatch',()=>{
  const r=fakeBrowser();r.tick();
  assert.equal(r.model.snapshot().renderer,'webgl');assert.equal(r.model.snapshot().faces,mesh.triangleCount);
  assert.equal(r.canvas().width,585);assert.equal(r.canvas().height,548);
  assert.deepEqual(palette(r,'chest'),[252,72,53]);
  assert.deepEqual(palette(r,'abs'),[255,187,69]);
  assert.deepEqual(palette(r,'lats'),[54,209,145]);
  const count=r.draws.length;for(let i=0;i<12;i++)r.tick();assert.equal(r.draws.length,count);
  r.model.setView('back');r.tick();assert.ok(Math.abs(r.model.snapshot().yaw-Math.PI)<.0001);
  r.model.zoom(.2);r.tick();assert.equal(r.model.snapshot().zoom,1.2);
  r.tap(mesh.regions.indexOf('lats')+1);r.tick();
  assert.equal(r.callbacks.at(-1),'lats');assert.equal(r.model.snapshot().selected,'lats');
  assert.notDeepEqual(palette(r,'lats'),[54,209,145]);
  const prev=r.callbacks.length;r.tap(0);r.tap(mesh.regions.indexOf('skin')+1);assert.equal(r.callbacks.length,prev);
  r.data.chest={known:true,r:1};r.model.refresh();r.tick();assert.deepEqual(palette(r,'chest'),[54,209,145]);
  r.canvas().listeners.keydown({key:'ArrowLeft',preventDefault(){}});r.tick();assert.ok(r.model.snapshot().yaw<Math.PI);
});
test('WebGL context loss retains selection, rotation, zoom and public controller',()=>{
  const r=fakeBrowser();r.tick();r.model.setView('back');r.model.zoom(.25);r.model.select('chest');r.tick();
  const before=r.model.snapshot();let stopped=false;r.canvas().listeners.webglcontextlost({preventDefault(){stopped=true}});
  r.tick();const after=r.model.snapshot();
  assert.equal(stopped,true);assert.equal(after.renderer,'canvas');assert.equal(after.selected,before.selected);assert.equal(after.yaw,before.yaw);assert.equal(after.zoom,before.zoom);
  assert.ok(after.faces>0);assert.equal(r.host.children.length,1);
  r.model.select('lats');assert.equal(r.callbacks.at(-1),'lats');
});
test('WebGL unavailable fallbacks to software renderer',()=>{
  const r=fakeBrowser({webgl:false});r.tick();assert.equal(r.model.snapshot().renderer,'canvas');assert.ok(r.model.snapshot().faces>0);
});

test('service-worker shell precaches embedded athlete and serves cached assets with network disabled',async()=>{
  const swSource=fs.readFileSync(path.resolve(__dirname,'../sw.js'),'utf8');
  const handlers={},cached=new Map(),deleted=[];let fetches=0;
  const sandbox={
    URL, self:{location:{origin:'http://localhost'},addEventListener:(k,f)=>handlers[k]=f,skipWaiting:()=>Promise.resolve(),clients:{claim:()=>Promise.resolve()}},
    caches:{open:async()=>({addAll:async names=>{for(const n of names)cached.set(n,{cache:n})}}),
      keys:async()=>['forge-shell-4.0','unrelated-cache','forge-shell-4.0-athlete-prototype-1'],
      delete:async k=>deleted.push(k),match:async req=>cached.get(typeof req==='string'?req:'./'+new URL(req.url).pathname.slice(1))},
    fetch:async()=>{fetches++;throw Error('offline')}
  };
  vm.runInNewContext(swSource,sandbox);
  const event=async(name,params={})=>{let promise;handlers[name]({...params,waitUntil:p=>promise=p,respondWith:p=>promise=p});return promise};
  await event('install');assert.ok(cached.has('./anatomy.js'));assert.ok(cached.has('./index.html'));
  await event('activate');assert.deepEqual(deleted,['forge-shell-4.0','forge-shell-4.0-athlete-prototype-1']);
  assert.deepEqual(await event('fetch',{request:{method:'GET',url:'http://localhost/anatomy.js',mode:'no-cors'}}),{cache:'./anatomy.js'});assert.equal(fetches,0);
  assert.deepEqual(await event('fetch',{request:{method:'GET',url:'http://localhost/index.html',mode:'navigate'}}),{cache:'./index.html'});assert.equal(fetches,1);
});
