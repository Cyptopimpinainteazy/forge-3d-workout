'use strict';
/* Real Chromium integration suite. Run npm install && npx playwright install chromium, then npm run test:browser. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
let passed=0;
const check=(name,fn)=>Promise.resolve().then(fn).then(()=>{passed++;console.log('PASS '+name)});
(async()=>{
  await new Promise((resolve,reject)=>{server.on('error',reject);server.listen(0,'localhost',resolve);});
  const url='http://localhost:'+server.address().port+'/index.html';
  let browser;
  try {
    browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
    for(const [profile,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
      const context=await browser.newContext({viewport,acceptDownloads:true,reducedMotion:'reduce'});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      const go=async v=>{await page.locator('#nav [data-v="'+v+'"]').click();await page.locator('#v-'+v).waitFor({state:'visible'});};
      const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow on '+profile);
      await page.goto(url);await page.waitForFunction(()=>document.querySelector('#status')?.textContent==='On-device storage'&&window.forgeAnatomy?.snapshot().faces>0);
      await check(profile+' initializes and has no horizontal overflow',async()=>{await noOverflow();assert.equal(await page.locator('#metricReady').innerText(),'—');});
      await check(profile+' interactive 3D front/back, zoom and selection',async()=>{await page.locator('#viewBack').click();await page.waitForFunction(()=>Math.abs(window.forgeAnatomy.snapshot().yaw-Math.PI)<.05);await page.locator('#zoomIn').click();await page.locator('#muscleSelect').selectOption('chest');assert.equal(await page.locator('#mName').innerText(),'Chest');assert.equal(await page.evaluate(()=>window.forgeAnatomy.snapshot().selected),'chest');});
      await check(profile+' creates training week and logs a real session',async()=>{await page.locator('#missionBtn').click();await page.locator('#v-plan').waitFor({state:'visible'});await page.locator('#genBtn').click();await go('training');await page.locator('#sessionCard [data-act=start]').click();let pos=await page.evaluate(()=>{const i=S.active.items.findIndex(i=>i.rows.some(r=>r.type==='work'));return {i,j:S.active.items[i].rows.findIndex(r=>r.type==='work')};});let log=page.locator('[data-act=log][data-i="'+pos.i+'"][data-j="'+pos.j+'"]');await log.click();await page.locator('#timer').waitFor({state:'visible'});assert.ok(await page.evaluate(()=>S.rest.end>Date.now()));await page.locator('[data-act=restadd]').click();await page.locator('[data-act=restskip]').click();await page.locator('[data-act=finish]').click();assert.equal(await page.evaluate(()=>S.sessions.length),1);await noOverflow();});
      await check(profile+' movement studio controls',async()=>{await page.locator('#demoMove').selectOption('curl');await page.locator('#demoPlay').click();assert.equal(await page.locator('#demoPlay').innerText(),'Pause demo');await page.locator('#demoReset').click();assert.equal(await page.locator('#demoPlay').innerText(),'Play demo');});
      await check(profile+' recovery check-in and relocated nutrition',async()=>{await go('recovery');assert.equal(await page.locator('#recoveryAnatomy #viewer').count(),1);for(const [key,val] of Object.entries({sleep:'8',energy:'4',soreness:'2',stress:'2'}))await page.locator('#recoveryForm [name='+key+']').fill(val);await page.locator('#recoveryForm button').click();assert.match(await page.locator('#recoveryResult').innerText(),/saved/);await page.locator('#nutMeal [name=meal]').fill('Fixture meal');await page.locator('#nutMeal [name=protein]').fill('20');await page.locator('#nutMeal button').click();assert.match(await page.locator('#nutTotals').innerText(),/Protein \(g\): 20/);await noOverflow();});
      await check(profile+' evolution measurements and arena XP',async()=>{await go('progress');await page.locator('#bodyHost [name=weight]').fill('80');await page.locator('#bodyHost form button').click();assert.match(await page.locator('#bodyHost [role=status]').innerText(),/saved/i);await go('arena');assert.match(await page.locator('#superhumanProgress').innerText(),/1 working sets/);assert.match(await page.locator('#arenaPanel').innerText(),/Daily recovery check-in · 1\/1/);await noOverflow();});
      await check(profile+' data persists across reload and backup export exists',async()=>{await go('today');await page.locator('[data-go=log]:visible').first().click();assert.match(await page.locator('#logTable').innerText(),/Work sets/);const download=page.waitForEvent('download');await page.locator('#forgeExport').click();assert.equal((await download).suggestedFilename(),'forge-backup.json');await page.reload();await page.waitForFunction(()=>S.sessions.length===1);assert.ok(await page.evaluate(()=>localStorage.getItem('forge.body.v1')&&localStorage.getItem('forge.nutrition.v1')));});
      await check(profile+' encrypted 3.2 fixture restores through UI',async()=>{page.on('dialog',async d=>{if(d.type()==='prompt')await d.accept('fixture-password-32');else await d.accept();});await page.locator('#forgeImport').setInputFiles(path.join(__dirname,'fixtures','forge32-encrypted.json'));await page.waitForFunction(()=>S.sessions[0]?.id==='legacy-001');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('forge.body.v1'))[0].weight),80);});
      await check(profile+' calisthenics generator, timed workout and saved calendar',async()=>{
        await go('training');await page.locator('[data-go=calisthenics]:visible').click();
        await page.locator('#caliFocus').selectOption('interval');await page.locator('[data-cali=generate]').click();
        await page.locator('[data-cali=warmup]').click();await page.locator('[data-cali=cooldown]').click();
        await page.locator('[data-cali=save]').click();assert.match(await page.locator('#caliStatus').innerText(),/saved/);
        await page.locator('[data-cali=schedule]').click();assert.match(await page.locator('#caliStatus').innerText(),/scheduled/);await noOverflow();
        await page.locator('[data-cali=startScheduled]').click();await page.locator('[data-cali=prepare]').click();
        await page.locator('[data-cali=skipPrep]').click();await page.locator('[data-cali=pauseTimer]').click();
        await page.locator('[data-cali=pauseTimer]').click();await page.locator('#caliActual').fill('10');
        await page.locator('[data-cali=logSet]').click();await page.locator('[data-cali=finish]').click();
        assert.match(await page.locator('#caliStatus').innerText(),/Workout saved/);
        assert.ok(await page.locator('#caliRoot').getByText('Warm-up seconds').isVisible());await noOverflow();
      });
      await check(profile+' family creation, invite and local scorecard persistence',async()=>{
        await go('arena');await page.locator('#familyMember').fill('Fixture athlete');
        await page.locator('#familyName').fill('Fixture crew');await page.locator('[data-family=create]').click();
        await page.locator('[data-family=invite]').click();const invite=JSON.parse(await page.locator('#familyOut').inputValue());
        const week=await page.evaluate(()=>ForgeFamily.weekStart());
        const card={version:1,familyId:invite.familyId,memberId:'fixture-member-01',member:'Fixture teammate',week,total:8,weekly:8,visits:2,weekVisits:2,days:2,updated:Date.now()};
        await page.locator('#familyCard').fill(JSON.stringify(card));await page.locator('[data-family=import]').click();
        assert.match(await page.locator('.family-ranking').innerText(),/Fixture teammate[\s\S]*80 XP/);
        await page.reload();await page.locator('.family-ranking').waitFor();assert.match(await page.locator('.family-ranking').innerText(),/Fixture teammate/);await noOverflow();
      });
      await check(profile+' no uncaught JavaScript errors',()=>assert.deepEqual(errors,[]));
      await context.close();
    }
    console.log('Browser integration passed: '+passed);
  } finally {await browser?.close();server.close();}
})().catch(e=>{console.error('Browser integration failed or launch blocked:',e);process.exitCode=1;server.close();});
