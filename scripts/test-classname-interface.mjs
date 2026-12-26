import { astroCli } from './astro-cli.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,firefox,webkit} from 'playwright';
import {readFile} from 'node:fs/promises';
const server=spawn(process.execPath,[astroCli,'dev','--host','127.0.0.1','--port','4328'],{env:{...process.env,ADH_BASE:'/'},stdio:'inherit'});
try{
 const url='http://127.0.0.1:4328/tools/classnames/';
 let ready=false;for(let i=0;i<90;i++){try{if((await fetch(url)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}assert.ok(ready,'Astro server ready');
 const response=await fetch('http://127.0.0.1:4328/classnames/vanilla.json');assert.ok(response.ok);const catalog=await response.json();assert.equal(catalog.report.filter(r=>r.status==='verified').length,8);assert.equal(catalog.records.length,11801);assert.equal(new Set(catalog.records.map(r=>r.name)).size,3188);
 for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
  const browser=await engine.launch();
  try{
   const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
   page.on('dialog',d=>d.accept());
   const errors=[];page.on('pageerror',e=>errors.push({page:page.url(),message:e.message}));
   page.on('requestfailed',r=>{if(r.resourceType()==='script')console.log(name+' script request failed: '+r.url()+' '+r.failure()?.errorText);});
   const l=id=>page.locator('#cm-'+id);
   const tab=async key=>{await page.locator('[data-cm-tab="'+key+'"]').click();assert.equal(await page.locator('[data-cm-tab="'+key+'"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('[data-cm-workspace]:not([hidden])').count(),1);};
   const readyPage=async()=>{await l('preview').waitFor({state:'attached'});await page.waitForFunction(()=>!document.querySelector('#cm-preview').disabled);};
   const fixture={version:1,sourceStatus:'test fixture',records:[{id:'dzobj_testapple',name:'Apple',kind:'config',label:'Apple',category:'gear',tags:'red fruit',imageCandidate:'https://samsobjectfinder.com/images/test-apple.png',provenance:'approved-for-display'},{id:'dzobj_testexternal',name:'ExternalTestAsset',kind:'config',label:'External asset',category:'gear',tags:'green fruit',imageCandidate:'https://samsobjectfinder.com/images/test-broken.png',provenance:'approved-for-display'},{id:'dzobj_testmodel',name:'wall.p3d',kind:'raw-model',label:'Wall',category:'structures',tags:'concrete wall',imageCandidate:null}]};
   await page.route('**/classnames/asset-candidates.json',r=>r.fulfill({json:fixture}));
   const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAY0lEQVR4nO3PQQ3AIADAQEAhctCEyongcVnSU9DOc/f4s6UDXjWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgff7DAfLiUrgbAAAAAElFTkSuQmCC','base64');
   await page.route('https://samsobjectfinder.com/images/test-apple.png',r=>r.fulfill({contentType:'image/png',body:png}));
   let brokenRequests=0;await page.route('https://samsobjectfinder.com/images/test-broken.png',r=>{brokenRequests++;return r.fulfill({status:404,body:''});});
   await page.goto(url+'?q=AMK_Bunker_Entrance');await readyPage();
   assert.equal(await page.locator('[data-cm-workspace]:not([hidden])').count(),1);for(const b of await page.locator('[data-cm-tab]').all()){const rect=await b.boundingBox();assert.ok(rect&&rect.height>=76&&rect.width>=44,'Workspace touch target too small');}
   assert.match(await l('status').innerText(),/8\/8 official sources/);
   assert.equal(await l('results').inputValue(),'AMK_Bunker_Entrance');
   assert.match(await l('detail').innerText(),/user-tested pilot/);
   await l('search').fill('Apple');await l('results').selectOption('Apple');
   await page.waitForFunction(()=>document.querySelector('#cm-detail h3')?.textContent==='Apple'&&document.querySelector('#cm-favorite')?.textContent==='Add favorite');
   // Favorite actions must remain above asynchronous preview content.
   assert.ok(await l('favorite').evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('#cm-asset-panel'))&Node.DOCUMENT_POSITION_FOLLOWING)),'Favorite action precedes image preview');
   const expectFavorites=async(expected,action)=>{
    try{await page.waitForFunction(names=>JSON.stringify(JSON.parse(localStorage.getItem('adh-classnames-v1')||'{}').favorites||[])===JSON.stringify(names),expected,{timeout:10000});}
    catch(e){const state=await page.evaluate(()=>({selection:document.querySelector('#cm-results')?.value,detail:document.querySelector('#cm-detail h3')?.textContent,button:document.querySelector('#cm-favorite')?.textContent,disabled:document.querySelector('#cm-favorite')?.disabled,storage:document.querySelector('#cm-storage-status')?.textContent,preview:document.querySelector('#cm-asset-status')?.textContent,favorites:JSON.parse(localStorage.getItem('adh-classnames-v1')||'{}').favorites,clicks:window.__adhFavoriteClicks}));throw Error(name+' '+action+' failed: '+JSON.stringify(state),{cause:e});}
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('adh-classnames-v1')).favorites),expected);
   };
   await page.evaluate(()=>{window.__adhFavoriteClicks=0;document.querySelector('#cm-favorite').addEventListener('click',()=>window.__adhFavoriteClicks++);});
   await l('favorite').click();await expectFavorites(['Apple'],'mouse add favorite');
   assert.equal(await l('favorite').innerText(),'Remove favorite');
   await l('favorite').focus();await page.keyboard.press('Enter');await expectFavorites([],'keyboard remove favorite');
   assert.equal(await l('favorite').innerText(),'Add favorite');
   await l('favorite').click();await expectFavorites(['Apple'],'mouse re-add favorite');
   assert.equal(await page.evaluate(()=>window.__adhFavoriteClicks),3,'Exactly three favorite clicks');
   await l('pick').click();assert.match(await l('selected-count').innerText(),/1 selected/);
   await tab('productivity');await l('collection-name').fill('Test loot');await l('save-collection').click();
   await tab('import');await l('example').click();await l('preview').click();assert.match(await l('stats').innerText(),/4 valid entries/);assert.match(await l('stats').innerText(),/1 repeated/);
   await l('input').fill('CustomTestItem');assert.ok(await l('confirm').isDisabled());
   await l('preview').click();await l('confirm').click();
   await page.reload();await readyPage();await l('search').fill('CustomTestItem');await l('results').selectOption('CustomTestItem');assert.match(await l('detail').innerText(),/Imported: Practice example/);
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('adh-classnames-v1')).favorites),['Apple']);await l('search').fill('');await l('view').selectOption('favorites');await page.waitForFunction(()=>{const s=document.querySelector('#cm-results');return s.options.length===1&&s.options[0].value==='Apple';});assert.equal(await l('results').locator('option').count(),1);assert.equal(await l('results').locator('option').first().getAttribute('value'),'Apple');
   await tab('productivity');await l('collections').selectOption('Test loot');await l('load-collection').click();assert.match(await l('selected-count').innerText(),/1 selected/);
   for(const fmt of ['txt','json','xml']){
    await tab('productivity');await l('export-format').selectOption(fmt);const pending=page.waitForEvent('download');await l('export').click();const d=await pending;const content=await readFile(await d.path(),'utf8');assert.ok(content.includes('Apple'));assert.ok(d.suggestedFilename().endsWith('.'+fmt));
    await tab('import');await l('file').setInputFiles({name:'roundtrip.'+fmt,mimeType:'text/plain',buffer:Buffer.from(content)});await page.waitForFunction(()=>document.querySelector('#cm-import-status').textContent.includes('File loaded locally'));await l('preview').click();assert.match(await l('stats').innerText(),/1 valid entries/);
   }
   await tab('productivity');const backupPending=page.waitForEvent('download');await l('backup').click();const backup=await backupPending;const bytes=await readFile(await backup.path());await tab('import');await l('clear').click();await tab('productivity');await l('restore').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:bytes});await page.waitForFunction(()=>document.querySelector('#cm-productivity-status').textContent.includes('Backup restored'));
   await l('manage-source').selectOption('Imported: Practice example');await l('rename').fill('Renamed test');await l('rename-source').click();await l('manage-source').selectOption('Imported: Renamed test');
   await tab('replacement');await l('replace-example').click();const original=await l('replace-input').inputValue();await tab('library');await tab('replacement');assert.equal(await l('replace-input').inputValue(),original);await l('replace-preview').click();assert.match(await l('replace-status').innerText(),/1 changes/);assert.ok(await l('replace-export').isDisabled());await l('replace-apply').click();assert.match(await l('replace-input').inputValue(),/name="WaterBottle"/);await l('replace-undo').click();assert.equal(await l('replace-input').inputValue(),original);await l('replace-redo').click();assert.match(await l('replace-input').inputValue(),/WaterBottle/);
   await l('replace-reset').click();
   // Native confirmation can finish after click resolves in Firefox; wait for the actual reset state.
   await page.waitForFunction(expected=>document.querySelector('#cm-replace-input')?.value===expected,original);
   assert.equal(await l('replace-input').inputValue(),original);
   assert.ok(await l('replace-undo').isDisabled(),'Reset must clear undo history');
   assert.ok(await l('replace-redo').isDisabled(),'Reset must clear redo history');
   await tab('gallery');
   assert.equal(await l('gallery-mode').inputValue(),'list','List-first browsing is the default');
   await l('gallery-query').fill('fruit');await page.waitForFunction(()=>document.querySelector('#cm-gallery-count').textContent.startsWith('2 matches'));
   assert.equal(await l('gallery-results').locator('.acav-list-picker button').count(),2);
   assert.equal(await l('gallery-results').locator('.acav-card').count(),0,'No expanded cards before selection');
   assert.equal(await l('gallery-results').locator('img').count(),0,'No list thumbnails before selection');
   await l('gallery-results').locator('.acav-list-picker').getByRole('button',{name:'Apple',exact:true}).click();
   assert.equal(await l('gallery-results').locator('.acav-card').count(),1);
   assert.equal(await l('gallery-results').locator('.acav-card img').count(),1);
   assert.equal(await l('gallery-results').locator('.acav-list-picker button[aria-pressed="true"]').innerText(),'Apple');
   await l('gallery-query').fill('red fruit');await page.waitForFunction(()=>document.querySelector('#cm-gallery-count').textContent.startsWith('1 matches'));
   assert.equal(await l('gallery-results').locator('.acav-card').count(),0,'Search clears selected preview');
   assert.equal(await l('gallery-results').locator('img').count(),0);
   await l('gallery-mode').selectOption('gallery');const appleImage=l('gallery-results').locator('img[alt="Apple representative preview"]');await appleImage.scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const img=document.querySelector('#cm-gallery-results img[alt="Apple representative preview"]');return img?.complete&&img.naturalWidth===64&&img.naturalHeight===64;});await l('gallery-results').getByRole('button',{name:'Enlarge Apple',exact:true}).click();
   assert.ok(await l('asset-dialog').isVisible());await l('asset-plus').click();assert.equal(await l('asset-zoom').innerText(),'125%');await l('asset-reset').click();assert.equal(await l('asset-zoom').innerText(),'100%');await l('asset-close').click();
   await l('gallery-query').fill('green fruit');await page.waitForFunction(()=>document.querySelector('#cm-gallery-results').textContent.includes('ExternalTestAsset'));
   await l('gallery-results').getByRole('button',{name:'Add favorite',exact:true}).click();
   await tab('library');await l('view').selectOption('favorites');await l('search').fill('ExternalTestAsset');await l('results').selectOption('ExternalTestAsset');assert.match(await l('detail').innerText(),/Saved external/);
   await tab('gallery');await l('gallery-results').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('#cm-gallery-results').textContent.includes('Image unavailable'));
   const before=brokenRequests;await l('gallery-mode').selectOption('list');await l('gallery-mode').selectOption('gallery');assert.equal(await l('gallery-results').locator('img').count(),0);assert.equal(brokenRequests,before);
   await l('gallery-kind').selectOption('raw-model');await l('gallery-query').fill('concrete wall');await page.waitForFunction(()=>document.querySelector('#cm-gallery-results').textContent.includes('wall.p3d'));assert.equal(await l('gallery-results').getByRole('button',{name:'Copy classname',exact:true}).count(),0);
   await l('gallery-kind').selectOption('config');await l('gallery-query').fill('red fruit');await page.waitForFunction(()=>document.querySelector('#cm-gallery-results').textContent.includes('Apple'));
   await l('gallery-source').selectOption('official');assert.match(await l('gallery-count').innerText(),/^1 matches/);
   await l('gallery-source').selectOption('external');assert.match(await l('gallery-count').innerText(),/^0 matches/);
   await l('gallery-source').selectOption('');await l('gallery-availability').selectOption('missing');assert.match(await l('gallery-count').innerText(),/^0 matches/);
   await l('gallery-availability').selectOption('all');
   await l('gallery-mode').selectOption('list');
   await page.setViewportSize({width:1440,height:900});
   assert.equal(await l('gallery-results').locator('.acav-card').count(),0,'Desktop list has no expanded cards before selection');
   await l('gallery-results').locator('.acav-list-picker').getByRole('button',{name:'Apple',exact:true}).focus();
   await page.keyboard.press('Enter');
   assert.equal(await l('gallery-results').locator('.acav-card').count(),1,'Desktop keyboard selection opens one card');
   await page.setViewportSize({width:390,height:844});
   assert.equal(await l('gallery-results').locator('.acav-card').count(),1,'Mobile resize preserves selected card');
   const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('body, body *')].map(e=>({tag:e.tagName,id:e.id,right:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width,scroll:e.scrollWidth,client:e.clientWidth})).filter(e=>(e.right>innerWidth+2||e.scroll>e.client+2)&&e.width>0).slice(0,20)}));assert.ok(layout.scroll<=layout.width+2,'mobile overflow: '+JSON.stringify(layout));
   assert.deepEqual(errors,[]);
   for(const route of ['types-editor','events-editor','spawnable-editor','configuration-workshop','economy']){await page.goto('http://127.0.0.1:4328/tools/'+route+'/',{waitUntil:'networkidle'});const menu=page.locator('.menu-toggle');await menu.waitFor({state:'visible'});await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'false');assert.deepEqual(errors,[],'Browser errors after loading '+route);const related=page.locator('[data-related-tools="'+route+'"]');await related.locator('summary').click();const link=related.locator('[data-related-id="classnames"]');assert.ok(await link.isVisible());assert.equal(await link.getAttribute('rel'),'noopener');assert.equal(await link.getAttribute('target'),'_blank');assert.match(await link.getAttribute('href'),/\/tools\/classnames\//);}
   await page.unroute('**/classnames/asset-candidates.json');
   await page.route('**/classnames/asset-candidates.json',r=>r.fulfill({status:503,body:'Unavailable'}));
   await page.goto(url+'?q=Apple');await readyPage();
   await page.waitForFunction(()=>document.querySelector('#cm-gallery-count').textContent.includes('unavailable'));
   assert.equal(await l('results').inputValue(),'Apple');
   assert.ok(!(await l('copy').isDisabled()));
   assert.match(await l('asset-status').innerText(),/unavailable/);
   assert.deepEqual(errors,[]);
   console.log(name+': Classname and Asset Viewer interface acceptance assertions passed');
  }finally{await browser.close();}
 }
}finally{server.kill();}
