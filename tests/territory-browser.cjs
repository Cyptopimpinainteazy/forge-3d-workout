'use strict';
// Real browser check: Territory is a main app view, the map loads with the street skin, and a GPS loop can be claimed.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.FORGE_APP_ROOT||path.join(__dirname,'..'));
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.mp4':'video/mp4','.mp3':'audio/mpeg','.png':'image/png'};
const server=http.createServer((req,res)=>{
  const name=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!name.startsWith(root+path.sep)||!fs.existsSync(name)||!fs.statSync(name).isFile())return res.writeHead(404).end();
  res.setHeader('Content-Type',types[path.extname(name)]||'application/octet-stream');res.end(fs.readFileSync(name));
});
(async()=>{
  await new Promise((r,j)=>{server.on('error',j);server.listen(0,'localhost',r)});
  const url='http://localhost:'+server.address().port+'/index.html';
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const ctx=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',geolocation:{latitude:39.7392,longitude:-104.9903},permissions:['geolocation']});
    const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message+' @ '+String(e.stack).split('\n').slice(0,3).join(' | ')));
    await page.goto(url);await page.waitForTimeout(800);
    await page.click('nav [data-v=territory]');await page.waitForTimeout(300);
    assert.ok(await page.locator('#v-territory.on').count()===1,'Territory should be a main view');
    assert.match(await page.textContent('nav .on'),/Territory/,'Territory nav should be selected');
    await page.waitForFunction(()=>!!document.querySelector('#tz-map.leaflet-container'),null,{timeout:20000});
    await page.waitForSelector('#tz-map .leaflet-tile-loaded',{timeout:20000});
    assert.ok(await page.locator('#tz-map .leaflet-tile-loaded').count()>0,'street tiles should load');
    const filter=await page.evaluate(()=>getComputedStyle(document.querySelector('#v-territory .leaflet-tile-pane')).filter);
    assert.notEqual(filter,'none','street skin filter should apply');
    // Simulated loop around a block, then claim.
    await page.click('#tz-start');
    const base={lat:39.7392,lng:-104.9903},d=0.0012;
    const loop=[[0,0],[0,1],[0,2],[0,3],[1,3],[2,3],[3,3],[3,2],[3,1],[3,0],[2,0],[1,0],[0,0]];
    for(const [i,j] of loop){await ctx.setGeolocation({latitude:base.lat+i*d/3,longitude:base.lng+j*d/3});await page.waitForTimeout(250);}
    await page.click('#tz-stop');await page.waitForTimeout(400);
    const status=await page.textContent('#tz-status');
    assert.match(status,/Claimed|Contested/,'loop should be claimed, got: '+status);
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('forge.depin.v5')||'{}'));
    assert.equal((saved.claims||[]).length,1,'the claim should be stored');
    assert.ok(saved.reward>0,'reward should be recorded');
    // Leaving the view stops demo playback; coming back keeps the claim.
    await page.click('nav [data-v=today]');await page.waitForTimeout(200);
    await page.click('nav [data-v=territory]');await page.waitForTimeout(300);
    assert.match(await page.textContent('#tz-reward'),/simulated \$X3/);
    assert.deepEqual(errors,[],'no page errors');
    await ctx.close();
  }finally{await browser.close();server.close();}
  console.log('territory ok');
})().catch(e=>{console.error(e);process.exit(1);});
