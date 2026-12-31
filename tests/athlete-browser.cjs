'use strict';
// Real browser acceptance (not interchangeable with mocked controller or native EGL tests).
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.FORGE_APP_ROOT||path.join(__dirname,'..'));
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  const name=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!name.startsWith(root+path.sep)||!fs.existsSync(name)||!fs.statSync(name).isFile())return res.writeHead(404).end();
  res.setHeader('Content-Type',types[path.extname(name)]||'application/octet-stream');res.end(fs.readFileSync(name));
});
(async()=>{
  assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'),/ForgeAnatomy.mount/,'use full extracted review app, not the release branch placeholder');
  await new Promise((r,j)=>{server.on('error',j);server.listen(0,'localhost',r)});
  let browser;
  try{
    browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
    const url='http://localhost:'+server.address().port+'/index.html';
    for(const [name,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
      const context=await browser.newContext({viewport,reducedMotion:'reduce',deviceScaleFactor:name==='mobile'?2:1});
      const page=await context.newPage(),errors=[],external=[];
      page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(new URL(url).origin))external.push(r.url())});
      await page.goto(url);await page.waitForFunction(()=>window.forgeAnatomy?.snapshot().faces>0);
      const snapshot=()=>page.evaluate(()=>window.forgeAnatomy.snapshot());
      assert.equal((await snapshot()).renderer,'webgl','WebGL did not initialize');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      await page.evaluate(()=>document.querySelector('#viewer').scrollIntoView({block:'center'}));await page.waitForTimeout(200);
      const target=page.locator('#viewer canvas');const box=await target.boundingBox();
      const first=(await snapshot()).frames;await page.waitForTimeout(350);assert.equal((await snapshot()).frames,first,'idle drawing should stop');
      await page.mouse.click(box.x+box.width*.5,box.y+box.height*(name==='mobile'?.3:.42));
      await page.waitForFunction(()=>window.forgeAnatomy.snapshot().selected!==null);
      assert.ok(['chest','abs'].includes((await snapshot()).selected),'front tissue should pick chest/abs');
      await page.locator('#viewBack').click();await page.waitForFunction(()=>Math.abs(window.forgeAnatomy.snapshot().yaw-Math.PI)<.01);
      await page.locator('#muscleSelect').selectOption('lats');assert.equal((await snapshot()).selected,'lats');
      await page.locator('#zoomIn').click();assert.ok((await snapshot()).zoom>1);
      await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
      await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.forgeAnatomy?.snapshot().faces>0);
      assert.equal((await snapshot()).renderer,'webgl');
      await context.setOffline(false);
      await page.evaluate(()=>{const gl=document.querySelector('#viewer canvas').getContext('webgl');const ext=gl.getExtension('WEBGL_lose_context');if(!ext)throw Error('WEBGL_lose_context unsupported');ext.loseContext();});
      await page.waitForFunction(()=>window.forgeAnatomy.snapshot().renderer==='canvas'&&window.forgeAnatomy.snapshot().faces>0);
      assert.equal(await page.locator('#viewer canvas').count(),1);assert.deepEqual(errors,[]);
      assert.deepEqual(external,[],'athlete boot should not request external network resources');
      console.log('PASS',name,'WebGL mount, pointer pick, view, zoom, idle, offline reload, context loss fallback');
      await context.close();
    }
    const fallback=await browser.newContext();await fallback.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:orig.call(this,type,...args);};});
    const page=await fallback.newPage();await page.goto(url);await page.waitForFunction(()=>window.forgeAnatomy?.snapshot().faces>0);
    assert.equal(await page.evaluate(()=>window.forgeAnatomy.snapshot().renderer),'canvas');console.log('PASS unavailable WebGL fallback');
    await fallback.close();
  }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
