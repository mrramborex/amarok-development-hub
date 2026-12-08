import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,firefox,webkit} from 'playwright';
const server=spawn(process.execPath,['node_modules/astro/astro.js','dev','--host','127.0.0.1','--port','4329'],{env:{...process.env,ADH_BASE:'/'},stdio:'inherit'});
try{
 const url='http://127.0.0.1:4329/tools/mapping-files/';let ready=false;for(let i=0;i<90;i++){try{if((await fetch(url)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}assert.ok(ready);
 for(const [name,engine] of Object.entries({chromium,firefox,webkit})){const browser=await engine.launch();try{
 const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route('**/classnames/vanilla.json',r=>r.fulfill({json:{records:[{name:'Apple',sourceId:'official'}],report:[{status:'verified'}]}}));
 await page.route('**/classnames/amarok.json',r=>r.fulfill({json:{records:[{name:'AMK_Bunker_Entrance',sourceId:'pilot'}]}}));
 const l=id=>page.locator('#mft-'+id),tab=async k=>{await page.locator('[data-mft-tab="'+k+'"]').click();assert.equal(await page.locator('[data-mft-panel]:not([hidden])').count(),1);assert.ok(await l('panel-'+k).isVisible());};
 await page.goto(url,{waitUntil:'networkidle'});await tab('validation');await l('example').click();await l('validate').click();assert.equal(await l('count2').innerText(),'1');assert.equal(await l('count3').innerText(),'1');
 await tab('dependency');await l('deps').click();assert.match(await l('dep-status').innerText(),/Inspection blocked/);await l('dep-example').click();await l('deps').click();await l('dep-results').waitFor();assert.match(await l('dep-summary').innerText(),/4 placements · 3 unique names/);assert.match(await l('dep-summary').innerText(),/Exact reference: 2/);await l('dep-filter').selectOption('unresolved');assert.equal(await l('dep-list').locator('li').count(),1);
 await tab('duplicate');await l('dup-example').click();await l('dups').click();assert.equal(await l('dup-count0').innerText(),'4');assert.equal(await l('dup-count1').innerText(),'1');assert.equal(await l('dup-count2').innerText(),'2');assert.equal(await l('dup-count3').innerText(),'2');await l('radius').fill('0');assert.ok(!(await l('dup-results').isVisible()));await l('dups').click();assert.equal(await l('dup-count3').innerText(),'0');const pending=page.waitForEvent('download');await l('dup-export').click();assert.equal((await pending).suggestedFilename(),'amarok-mapping-duplicates.json');
 await tab('validation');assert.match(await l('text').inputValue(),/4500.2/);await l('validate').click();assert.equal(await l('count2').innerText(),'0');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow');assert.deepEqual(errors,[]);console.log(name+': Mapping File Toolkit interface assertions passed');
 }finally{await browser.close();}}
}finally{server.kill();}
