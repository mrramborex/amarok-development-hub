import { astroCli } from './astro-cli.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium,firefox,webkit} from 'playwright';
const origin='http://127.0.0.1:4336',base='/amarok-development-hub';
const server=spawn(process.execPath,[astroCli,'dev','--host','127.0.0.1','--port','4336'],{env:{...process.env,ADH_BASE:base},stdio:'inherit'});
const report={schemaVersion:1,commit:process.env.GITHUB_SHA??null,results:[]};
const terrains=[['chernarusplus','ChernarusPlus',15360],['enoch','Livonia',12800],['sakhal','Sakhal',15360],['nasdara','Nasdara',16384]];
try{
 let ready=false;for(let i=0;i<90;i++){try{if((await fetch(origin+base+'/tools/positions-editor/')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}assert.ok(ready,'Terrain acceptance server ready');
 for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
  const browser=await engine.launch();
  try{
   const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(30000);
   await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   const t=key=>page.locator('[data-ate="'+key+'"]'),select=page.locator('#ate-terrain');
   const go=async()=>assert.ok((await page.goto(origin+base+'/tools/positions-editor/',{waitUntil:'load'}))?.ok());
   const waitText=async(key,part)=>page.waitForFunction(({key,part})=>document.querySelector('[data-ate="'+key+'"]')?.textContent.includes(part),{key,part});
   const test=async(label,fn)=>{try{await fn();report.results.push({browser:name,label,status:'passed'});}catch(e){report.results.push({browser:name,label,status:'failed',reason:e.message});}console.log(name+' '+label+': '+report.results.at(-1).status);};
   for(const [id,title,size] of terrains){
    await test(title+' official imagery and bounds',async()=>{
     await go();if(id!=='chernarusplus')await select.selectOption(id);
     await waitText('layer-status','Official '+title+' terrain image');
     assert.equal(await t('surface').locator('image').count(),1);
     assert.ok((await t('surface').locator('image').getAttribute('href')).includes('/terrain/'+id+'/'));
     assert.equal(await t('terrain-title').innerText(),title+' · '+size+' × '+size+' m');
     assert.equal(await t('goto-x').getAttribute('max'),String(size));assert.equal(await t('goto-z').getAttribute('max'),String(size));
     assert.match(await t('layer-status').innerText(),/provisional calibration/);
     assert.equal(await page.locator('#ate-map [data-ate="imagery"]').count(),0,'No imagery toggle');
    });
   }
   await test('Coordinate navigation, grid, zoom and measurement',async()=>{
    await go();await waitText('layer-status','Official ChernarusPlus terrain image');
    await t('goto-x').fill('9000');await t('goto-z').fill('7500');await t('goto').click();
    assert.equal(await t('coords').innerText(),'X 9000.00 · Z 7500.00');assert.ok(await t('copy').isEnabled());
    await t('goto-x').fill('16000');await t('goto').click();assert.match(await t('notice').innerText(),/Enter valid X\/Z/);
    await t('reset').click();const w=async()=>Number(await t('surface').locator('image').getAttribute('width'));
    assert.equal(await w(),600);await t('in').click();assert.equal(await w(),900);await t('out').click();assert.ok(Math.abs(await w()-600)<.001);
    await t('grid').click();assert.equal(await t('grid').getAttribute('aria-pressed'),'false');await t('grid').click();assert.equal(await t('grid').getAttribute('aria-pressed'),'true');
    await t('measure').click();await t('surface').scrollIntoViewIfNeeded();const box=await t('surface').boundingBox();assert.ok(box&&box.width>0);
    await t('surface').click({position:{x:box.width*.25,y:box.height*.5}});await t('surface').click({position:{x:box.width*.75,y:box.height*.5}});
    const distance=await t('distance').innerText();assert.match(distance,/^Distance: [\d.]+ m$/);assert.ok(Math.abs(Number(distance.match(/[\d.]+/)[0])-7680)<100,distance);
   });
   await test('Unavailable imagery falls back without blocking coordinates',async()=>{
    await page.route('**/terrain/**/*',r=>/\.(png|webp)(\?|$)/.test(r.request().url())?r.abort():r.fallback());
    try{await go();await waitText('layer-status','Official reference image unavailable or invalid');assert.equal(await t('surface').locator('image').count(),0);
     await t('goto-x').fill('100');await t('goto-z').fill('200');await t('goto').click();assert.equal(await t('coords').innerText(),'X 100.00 · Z 200.00');
    }finally{await page.unroute('**/terrain/**/*');}
   });
   await test('Mobile map selector precedes map and remains usable',async()=>{
    await page.setViewportSize({width:390,height:844});await go();
    const button=page.locator('[data-pos-view="map"]');await button.click();await select.waitFor({state:'visible'});
    await select.selectOption('enoch');await waitText('layer-status','Official Livonia terrain image');
    const a=await select.boundingBox(),b=await page.locator('#ate-map').boundingBox();assert.ok(a&&b&&a.y+a.height<=b.y+1,'Selector must be above terrain map');
    assert.equal(await button.getAttribute('aria-pressed'),'true');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Mobile horizontal overflow');
    await page.setViewportSize({width:1440,height:900});
   });
  }finally{await browser.close();}
 }
}finally{server.kill();report.status=report.results.length===21&&report.results.every(x=>x.status==='passed')?'passed':'failed';await mkdir('acceptance-report',{recursive:true});await writeFile('acceptance-report/terrain-interface.json',JSON.stringify(report,null,2)+'\n');console.log('Terrain interface acceptance: '+report.results.filter(x=>x.status==='passed').length+'/21 PASS');}
assert.equal(report.status,'passed',JSON.stringify(report.results.filter(x=>x.status==='failed')));
