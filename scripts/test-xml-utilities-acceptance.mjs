import { astroCli } from './astro-cli.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {chromium,firefox,webkit} from 'playwright';
const base='/amarok-development-hub',origin='http://127.0.0.1:4335';
const server=spawn(process.execPath,[astroCli,'dev','--host','127.0.0.1','--port','4335'],{env:{...process.env,ADH_BASE:base},stdio:'inherit'});
const report={schemaVersion:1,commit:process.env.GITHUB_SHA??null,results:[]};
const fixtures={
 types:'<types><type name="Apple"><nominal>10</nominal><min>5</min><custom>keep</custom></type><type name="Pear"><nominal>8</nominal></type></types>',
 events:'<events><event name="Example"><nominal>10</nominal><min>5</min><max>20</max><active>1</active><children><child type="Keep"/></children><custom>keep</custom></event><event name="Other"><nominal>9</nominal></event></events>',
 spawn:'<spawnabletypes><type name="Example"><cargo chance="0.4"><item name="Apple" chance="0.25" custom="keep"/></cargo><custom>keep</custom></type><type name="Other"><cargo chance="0.6"/></type></spawnabletypes>',
 pos:'<eventposdef><event name="Example"><pos x="100" z="200" a="90" custom="keep"/></event></eventposdef>'
};
try{
 let ready=false;for(let i=0;i<90;i++){try{if((await fetch(origin+base+'/tools/')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}assert.ok(ready,'Acceptance server ready');
 for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
  const browser=await engine.launch();
  try{
   const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(10000);
   page.on('dialog',d=>d.accept());
   await page.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin||u.protocol==='blob:'||u.protocol==='data:'?r.continue():r.abort();});
   const l=id=>page.locator('#'+id);
   const go=async route=>assert.ok((await page.goto(origin+base+'/tools/'+route+'/',{waitUntil:'load'}))?.ok(),route);
   const check=async (id,pattern)=>assert.match(await l(id).innerText(),pattern);
   const waitText=async (id,part)=>await page.waitForFunction(({id,part})=>document.getElementById(id)?.textContent.includes(part),{id,part});
   const getDownload=async (id,filename)=>{const pending=page.waitForEvent('download');await l(id).click();const d=await pending;assert.equal(d.suggestedFilename(),filename);return readFile(await d.path(),'utf8');};
   const file=async(id,name,content)=>l(id).setInputFiles({name,mimeType:'text/plain',buffer:Buffer.from(content)});
   const test=async(label,fn)=>{try{await fn();report.results.push({browser:name,label,status:'passed'});}catch(e){report.results.push({browser:name,label,status:'failed',reason:e.message});}console.log(name+' '+label+': '+report.results.at(-1).status);};
   await test('Configuration workshop formatting, baseline, validation and export',async()=>{
    await go('configuration-workshop');const src='{"value":1234567890123456789,"label":"a b"}';
    await l('tool-text').fill(src);await l('config-mode').selectOption('json');await l('config-baseline').click();await l('config-format').click();
    const formatted=await l('tool-text').inputValue();assert.ok(formatted.includes('1234567890123456789'));assert.ok(formatted.includes('"a b"'));assert.notEqual(formatted,src);await page.getByText('Compare with original',{exact:true}).click();await l('config-diff').waitFor({state:'visible'});await check('config-diff',/First differing line/);
    await l('validate-now').click();await check('validation-output',/Syntax valid/);assert.equal(JSON.parse(await getDownload('validate-export','amarok-validation-report.json')).status,'valid');
    await l('tool-text').fill('{"broken":');assert.ok(await l('validate-export').isDisabled());await l('config-format').click();assert.equal(await l('tool-text').inputValue(),'{"broken":');await check('config-result',/Formatting refused/);
    await l('tool-restore').click();assert.equal(await l('tool-text').inputValue(),src);
   });
   await test('Workspace import, original protection, copy download and reset',async()=>{
    await go('workspace');await file('tool-file','source.xml','<root>original</root>');await waitText('tool-status','Loaded source.xml');
    assert.equal(await l('tool-name').inputValue(),'source-working-copy.xml');await l('tool-text').fill('<root>changed</root>');await l('tool-name').fill('source.xml');await l('tool-save').click();await check('tool-status',/different from the original/);
    await l('tool-name').fill('source-working-copy.xml');assert.equal(await getDownload('tool-save','source-working-copy.xml'),'<root>changed</root>');
    await l('tool-restore').click();assert.equal(await l('tool-text').inputValue(),'<root>original</root>');await l('tool-clear').click();assert.equal(await l('tool-text').inputValue(),'');assert.ok(await l('tool-restore').isDisabled());
   });
   await test('Validator invalid and valid XML plus report export',async()=>{
    await go('validator');await l('val-format').selectOption('xml');await l('val-text').fill('<root><broken></root>');await l('val-run').click();await check('val-output',/Syntax errors detected/);
    assert.equal(JSON.parse(await getDownload('val-export','amarok-validation-report.json')).status,'invalid');
    await l('val-text').fill('<root><valid/></root>');assert.ok(await l('val-export').isDisabled());await l('val-run').click();await check('val-output',/Syntax valid/);await l('val-clear').click();assert.ok(await l('val-export').isDisabled());
   });
   await test('Economy inspector recognizes types and rejects malformed XML',async()=>{
    await go('economy');await file('eco-file','types.xml',fixtures.types);await waitText('eco-status','Loaded types.xml');await l('eco-run').click();await check('eco-out',/Root: types · 2 direct entries/);
    await l('eco-text').fill('<types><type></types>');await l('eco-run').click();await check('eco-out',/Inspection blocked/);await l('eco-clear').click();await check('eco-out',/No current inspection result/);
   });
   const bulk=async({route,prefix,b,select,field,operation,amount,fixture,filename,expected,unchanged,search})=>{
    await go(route);assert.ok(await l(prefix+'-export').isDisabled());await l(prefix+'-source').fill('<wrong/>');await l(prefix+'-open').click();assert.ok(await l(prefix+'-reset').isDisabled());
    await l(prefix+'-source').fill(fixture);await l(prefix+'-open').click();await waitText(prefix+'-status','Loaded 2');await l(prefix+'-search').fill(search);assert.equal(await l(prefix+'-items').locator('option').count(),1);await l(prefix+'-items').selectOption('0');
    await l(b+'-search').fill(search);await l(b+'-'+select).click();await l(b+'-'+field).selectOption(operation);await l(b+'-amount').fill(amount);await l(b+'-preview').click();assert.ok(await l(prefix+'-export').isDisabled());await l(b+'-apply').click();
    const out=await getDownload(prefix+'-export',filename);assert.match(out,expected);assert.match(out,unchanged);assert.match(out,/custom[^>]*>keep<\/custom>/);
    await l(prefix+'-reset').click();assert.ok(await l(prefix+'-export').isDisabled());assert.equal(await l(prefix+'-source').inputValue(),fixture);
   };
   await test('Types editor filtered bulk preview, export and restore',()=>bulk({route:'types-editor',prefix:'types',b:'bulk',select:'select',field:'field',operation:'nominal',amount:'12',fixture:fixtures.types,filename:'types-working-copy.xml',expected:/<nominal>12<\/nominal>/,unchanged:/<nominal>8<\/nominal>/,search:'Apple'}));
   await test('Events editor filtered bulk preview, export and restore',()=>bulk({route:'events-editor',prefix:'events',b:'eb',select:'select',field:'field',operation:'nominal',amount:'12',fixture:fixtures.events,filename:'events-working-copy.xml',expected:/<nominal>12<\/nominal>/,unchanged:/<nominal>9<\/nominal>/,search:'Example'}));
   await test('Spawnable editor filtered chance preview, export and restore',()=>bulk({route:'spawnable-editor',prefix:'spawn',b:'sb',select:'select',field:'target',operation:'cargo-group',amount:'0.7',fixture:fixtures.spawn,filename:'cfgspawnabletypes-working-copy.xml',expected:/<cargo chance="0.7">/,unchanged:/<cargo chance="0.6"\/>/,search:'Example'}));
   await test('Spawn positions add, undo, redo and export',async()=>{
    await go('positions-editor');await l('pos-source').fill(fixtures.pos);await l('pos-open').click();await waitText('pos-status','Loaded 1 event groups');await l('pos-events').selectOption('0');
    await l('pos-new-x').fill('9000');await l('pos-new-z').fill('7500');await l('pos-new-a').fill('45');await l('pos-add').click();assert.equal(await l('pos-index').locator('option').count(),2);
    await l('pos-undo').click();assert.equal(await l('pos-index').locator('option').count(),1);assert.ok(await l('pos-export').isDisabled());await l('pos-redo').click();assert.equal(await l('pos-index').locator('option').count(),2);
    const out=await getDownload('pos-export','cfgeventspawns-working-copy.xml');assert.match(out,/<pos x="9000" z="7500" a="45"/);assert.match(out,/custom="keep"/);
   });
  }finally{await browser.close();}
 }
}finally{server.kill();report.status=report.results.length===24&&report.results.every(x=>x.status==='passed')?'passed':'failed';await mkdir('acceptance-report',{recursive:true});await writeFile('acceptance-report/xml-utilities.json',JSON.stringify(report,null,2)+'\n');console.log('XML utilities acceptance: '+report.results.filter(x=>x.status==='passed').length+'/24 PASS');}
assert.equal(report.status,'passed',JSON.stringify(report.results.filter(x=>x.status==='failed')));
