'use strict';
// Real browser workflow: Programs -> Add to calendar saves directly, shows on the calendar, and survives reload.
// Runs on device storage and with an in-page stand-in for the signed-in artifact database.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.FORGE_APP_ROOT||path.join(__dirname,'..'));
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.mp4':'video/mp4','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{
  const name=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!name.startsWith(root+path.sep)||!fs.existsSync(name)||!fs.statSync(name).isFile())return res.writeHead(404).end();
  res.setHeader('Content-Type',types[path.extname(name)]||'application/octet-stream');res.end(fs.readFileSync(name));
});
// Stand-in for window.claude: a database kept in window.__cloud, so the signed-in code path runs.
const cloudInit=()=>{
  const store=window.__cloud={};
  const doc=(p)=>({set:async(o)=>{store[p]=JSON.parse(JSON.stringify(o));},get:async()=>({exists:!!store[p],data:()=>store[p]}),delete:async()=>{delete store[p];}});
  window.claude={use:async(n)=>n==='db'?{doc,collection:(p)=>({get:async()=>({docs:Object.keys(store).filter(k=>k.startsWith(p+'/')).map(k=>({id:k.slice(p.length+1),data:()=>store[k]}))})})}:{id:async()=>'user-1'}};
};
async function openCalendarFlow(page){
  await page.evaluate(()=>document.querySelector('[data-go=calisthenics]')?.click());
  await page.waitForTimeout(300);
  await page.click('[data-cali=tab][data-tab=programs]');
  await page.waitForTimeout(200);
  await page.locator('[data-cali=programToCalendar]').first().click();
}
(async()=>{
  await new Promise((r,j)=>{server.on('error',j);server.listen(0,'localhost',r)});
  const url='http://localhost:'+server.address().port+'/index.html';
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    // Device storage: add, check it is stored, reload and check it survives.
    {
      const ctx=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
      const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url);await page.waitForTimeout(800);
      await openCalendarFlow(page);
      const status=await page.textContent('#caliStatus');
      assert.match(status,/Added .+ to your calendar/,'Add to calendar should save directly, got: '+status);
      assert.equal(await page.locator('[data-cali=addPlan]').count(),0,'no second confirm step should remain');
      // Selecting the day expands the workout with its movements and demo clips.
      await page.click('[data-cali=tab][data-tab=calendar]');
      await page.waitForTimeout(200);
      const expanded=await page.locator('.cali-day-workout[open]').count();
      assert.ok(expanded>=1,'the selected day should show an expanded workout');
      const steps=await page.locator('.cali-day-workout[open] .cali-day-step').count();
      assert.ok(steps>0,'the expanded workout should list its movements');
      assert.ok(await page.locator('.cali-day-clip').count()>0,'movements should have demo clips');
      const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('forge3d.state.v1')).profile.calisthenics.schedule.length);
      assert.equal(stored,1,'entry should be stored on device');
      await page.reload();await page.waitForTimeout(800);
      await page.evaluate(()=>document.querySelector('[data-go=calisthenics]')?.click());
      await page.click('[data-cali=tab][data-tab=calendar]');
      const again=await page.evaluate(()=>JSON.parse(localStorage.getItem('forge3d.state.v1')).profile.calisthenics.schedule.length);
      assert.equal(again,1,'entry should survive a reload');
      assert.deepEqual(errors,[],'no page errors on device storage');
      await ctx.close();
    }
    // Signed-in storage: add writes the calendar into the profile in the database.
    {
      const ctx=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
      await ctx.addInitScript(cloudInit);
      const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url);await page.waitForFunction(()=>window.__cloud!==undefined);await page.waitForTimeout(1500);
      await openCalendarFlow(page);
      await page.waitForTimeout(400);
      const status=await page.textContent('#caliStatus');
      assert.match(status,/Added .+ to your calendar/,'signed-in add should report success, got: '+status);
      const saved=await page.evaluate(()=>{const pr=window.__cloud['data/users/user-1/profile'];return pr?pr.calisthenics?.schedule?.length:-1;});
      assert.equal(saved,1,'entry should be written to the signed-in profile');
      assert.deepEqual(errors,[],'no page errors when signed in');
      await ctx.close();
    }
  }finally{
    await browser.close();server.close();
  }
  console.log('calendar workflow ok');
})().catch(e=>{console.error(e);process.exit(1);});
