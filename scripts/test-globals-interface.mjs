import { astroCli } from './astro-cli.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,firefox,webkit} from 'playwright';
import {readFile} from 'node:fs/promises';
import {profiles,profileValue,referenceState} from '../src/lib/globals-profiles.mjs';
import {reference,checkGlobal} from '../src/lib/globals-editor.mjs';
assert.equal(Object.keys(profiles).length,4);
for(const [id,p] of Object.entries(profiles)){
 assert.equal(Object.keys(p.values).length,30,id);
 for(const e of reference){assert.equal(p.values[e.name].type,e.type);assert.equal(checkGlobal(e.type,p.values[e.name].value),'');assert.equal(profileValue(id,e),p.values[e.name].value);}
}
assert.equal(profiles.nasdara.values.ZombieMaxCount.value,'1200');
assert.equal(profiles.nasdara.values.CleanupLifetimeDeadInfected.value,'300');
assert.equal(referenceState('enoch',{name:'LootDamageMin',type:'1',value:'0',editable:true}),'matches');
assert.equal(referenceState('nasdara',{name:'ZombieMaxCount',type:'0',value:'1000',editable:true}),'different');
assert.equal(profileValue('missing',{name:'ZombieMaxCount',type:'0'}),null);
console.log('Globals reference profile assertions passed');
const server=spawn(process.execPath,[astroCli,'dev','--host','127.0.0.1','--port','4327'],{env:{...process.env,ADH_BASE:'/'},stdio:'inherit'});
try{
 const url='http://127.0.0.1:4327/tools/globals-editor/';
 let ready=false;for(let i=0;i<90;i++){try{if((await fetch(url)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}assert.ok(ready,'Astro server ready');
 for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
  const browser=await engine.launch();
  try{
   const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
   page.on('dialog',d=>d.accept());
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);const l=id=>page.locator('#g-'+id);
   await l('example').click();await l('status').getByText('Loaded 30 variables.',{exact:true}).waitFor();
   await l('profile').selectOption('nasdara');assert.match(await l('reference-summary').innerText(),/28 match · 2 different/);
   await l('differences').check();assert.equal(await l('items').locator('option').count(),2);await l('differences').uncheck();
   await l('search').fill('maximum infected');await l('items').selectOption({label:await l('items').locator('option').first().innerText()});
   assert.equal(await l('value').inputValue(),'1000');await l('default').click();assert.equal(await l('value').inputValue(),'1200');assert.ok(await l('export').isDisabled());
   await l('value').fill('1.5');assert.ok(await l('apply').isDisabled());await l('value').fill('1200');await l('apply').click();assert.match(await l('summary').innerText(),/1 changed/);
   await l('undo').click();assert.equal(await l('value').inputValue(),'1000');await l('redo').click();assert.equal(await l('value').inputValue(),'1200');
   const downloadPromise=page.waitForEvent('download');await l('export').click();const download=await downloadPromise;const file=await download.path();const xml=await readFile(file,'utf8');assert.match(xml,/name="ZombieMaxCount" type="0" value="1200"/);
   await l('file').setInputFiles({name:'globals.xml',mimeType:'application/xml',buffer:Buffer.from(xml)});await l('status').getByText('Loaded 30 variables.',{exact:true}).waitFor();assert.match(await l('summary').innerText(),/0 changed/);
   await l('search').fill('flag refresh interval');await l('items').selectOption({index:0});await page.getByLabel('Duration amount').fill('2');await page.getByLabel('Duration unit').selectOption('86400');await page.getByRole('button',{name:'Use duration',exact:true}).click();assert.equal(await l('value').inputValue(),'172800');await l('discard').click();
   await l('source').fill('<types/>');await l('open').click();assert.match(await l('status').innerText(),/Expected unnamespaced variables root/);assert.ok(await l('export').isDisabled());
   assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile horizontal overflow');
   console.log(name+': Globals interface assertions passed');
  }finally{await browser.close();}
 }
}finally{server.kill();}
