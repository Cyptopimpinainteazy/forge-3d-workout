'use strict';
// Real browser check: Evolution page daily card — weigh-in (with scale photo), goal, water and sayings persist.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.FORGE_APP_ROOT||path.join(__dirname,'..'));
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.mp4':'video/mp4','.mp3':'audio/mpeg','.png':'image/png'};
const server=http.createServer((req,res)=>{
  const name=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!name.startsWith(root+path.sep)||!fs.existsSync(name)||!fs.statSync(name).isFile())return res.writeHead(404).end();
  res.setHeader('Content-Type',types[path.extname(name)]||'application/octet-stream');res.end(fs.readFileSync(name));
});
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64');
(async()=>{
  await new Promise((r,j)=>{server.on('error',j);server.listen(0,'localhost',r)});
  const url='http://localhost:'+server.address().port+'/index.html';
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const ctx=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
    const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);await page.waitForTimeout(800);
    await page.click('[data-v=progress]');await page.waitForTimeout(400);
    assert.equal(await page.locator('#dailyCard').count(),1,'daily card should render on Evolution');
    // Goal
    await page.locator('#dailyCard details summary').click();
    await page.fill('#dailyCard [data-dy=goal-form] input[name=kg]','72');
    await page.fill('#dailyCard [data-dy=goal-form] input[name=date]','2027-03-31');
    await page.click('#dailyCard [data-dy=goal-form] button[type=submit]');
    await page.waitForTimeout(200);
    const goal=await page.evaluate(()=>JSON.parse(localStorage.getItem('forge.daily.v1')).goal);
    assert.deepEqual(goal,{kg:72,date:'2027-03-31'},'goal should save');
    // Weigh-in with a scale photo
    await page.fill('#dailyCard [data-dy=weighin] input[name=kg]','80.5');
    await page.setInputFiles('#dailyCard [data-dy=weighin] input[name=photo]',{name:'scale.png',mimeType:'image/png',buffer:PNG});
    await page.click('#dailyCard [data-dy=weighin] button[type=submit]');
    await page.waitForTimeout(600);
    const bw=await page.evaluate(()=>S.profile.bwLog.map(r=>r.kg));
    assert.deepEqual(bw,[80.5],'weigh-in should go to the bodyweight log');
    const photoCount=await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('forge.scale.v1')||'{}')).length);
    assert.equal(photoCount,1,'scale photo should be stored on the device');
    assert.ok(await page.locator('#dailyCard .daily-photos img').count()>=1,'scale photo should show');
    assert.match(await page.textContent('#dailyCard .daily-goal'),/kg to go/,'goal progress should show');
    // Water
    await page.click('#dailyCard [data-dy=cup-plus]');await page.click('#dailyCard [data-dy=cup-plus]');
    await page.waitForTimeout(150);
    assert.match(await page.textContent('#dailyCard'),/2 of 8 cups today/,'water count should update');
    await page.selectOption('#dailyCard [data-dy=goal]','10');
    assert.match(await page.textContent('#dailyCard'),/2 of 10 cups today/,'water goal should change');
    // Sayings
    assert.ok((await page.textContent('#dailyCard')).length>0);
    assert.match(await page.textContent('#dailyCard'),/Today/);assert.match(await page.textContent('#dailyCard'),/This week/);
    // Reload: everything persists
    await page.reload();await page.waitForTimeout(800);
    await page.click('[data-v=progress]');await page.waitForTimeout(400);
    assert.match(await page.textContent('#dailyCard'),/2 of 10 cups today/,'water should survive reload');
    assert.ok(await page.locator('#dailyCard .daily-photos img').count()>=1,'photo should survive reload');
    assert.deepEqual(errors,[],'no page errors');
    await ctx.close();
  }finally{await browser.close();server.close();}
  console.log('daily card ok');
})().catch(e=>{console.error(e);process.exit(1);});
