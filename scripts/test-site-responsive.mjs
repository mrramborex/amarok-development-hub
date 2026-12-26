import { astroCli } from './astro-cli.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const report={schemaVersion:1,commit:process.env.GITHUB_SHA??null,results:[]};
import {readFileSync} from 'node:fs';
import {chromium,firefox,webkit} from 'playwright';
import {relatedTools} from '../src/lib/related-tools.mjs';
const data=name=>JSON.parse(readFileSync(new URL('../src/data/'+name+'.json',import.meta.url),'utf8'));
const base='/amarok-development-hub';
const origin='http://127.0.0.1:4330';
const paths=['/','/mods/','/roadmap/','/community/','/resources/','/docs/','/changelog/','/updates/','/tools/',...Object.keys(relatedTools).map(id=>'/tools/'+id+'/'),...data('projects').map(p=>'/mods/'+p.slug+'/'),...data('community-resources').map(p=>'/community/'+p.slug+'/'),...data('announcements').map(p=>'/updates/'+p.slug+'/')];
const server=spawn(process.execPath,[astroCli,'dev','--host','127.0.0.1','--port','4330'],{env:{...process.env,ADH_BASE:base},stdio:'inherit'});
const failures=[];
const dimensions=[{width:390,height:844},{width:768,height:1024},{width:1440,height:900}];
try{
 let ready=false;
 for(let i=0;i<60;i++){try{if((await fetch(origin+base+'/')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}
 assert.ok(ready,'Responsive review server ready');
 for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
  const browser=await engine.launch();
  try{
   for(const viewport of dimensions){
    const page=await browser.newPage({viewport});
    page.setDefaultTimeout(8000);
    await page.addInitScript(()=>{try{localStorage.setItem('adh-theme-v2','orange')}catch{}}); // Legacy preferences must not override selected identity.
    try{
     for(const path of paths){
      const label=name+' '+viewport.width+' '+path;
      const scenario=viewport.width+'px '+path;
      try{
       const response=await page.goto(origin+base+path,{waitUntil:'domcontentloaded',timeout:20000});
       assert.ok(response?.ok(),'Page response');
       const nav=page.locator('.main-nav');
       const menu=page.locator('.menu-toggle');
       await page.waitForFunction(()=>{const m=document.querySelector('.menu-toggle');return m&&m.hidden===!matchMedia('(max-width: 760px)').matches;});
       if(viewport.width<=760){
        assert.equal(await menu.getAttribute('aria-expanded'),'false');
        await menu.focus();await page.keyboard.press('Enter');
        await nav.waitFor({state:'visible'});
        assert.equal(await menu.getAttribute('aria-expanded'),'true');
       }else{assert.ok(await nav.isVisible());assert.ok(!(await menu.isVisible()));}
       assert.equal(await page.locator('#theme').count(),0,'Theme selector retired');
       assert.equal(await page.locator('html').getAttribute('data-theme'),'blue');
       assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()),'#29bddf');
       assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'dark');
       const logo=page.locator('.brand img.logo');
       await logo.waitFor({state:'visible'});
       await page.waitForFunction(()=>{const img=document.querySelector('.brand img.logo');return img?.complete&&img.naturalWidth>0;});
       assert.equal(await logo.evaluate(img=>img.naturalWidth),256);
       assert.equal(await logo.evaluate(img=>img.naturalHeight),205);
       assert.equal(new URL(await logo.getAttribute('src'),origin).pathname,base+'/branding/amarok-header.webp');
       assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),base+'/branding/amarok-favicon.png');
       const logoSize=await logo.boundingBox();assert.ok(logoSize&&logoSize.width>0&&Math.abs(logoSize.height/logoSize.width-1122/1402)<0.03,'Logo aspect ratio');
       const links=await nav.locator('a').evaluateAll(as=>as.map(a=>({text:a.textContent.trim(),href:a.getAttribute('href')})));
       assert.deepEqual(links.map(a=>a.text),['Home','Mods','Roadmap','Community','Resources','Developer Tools','Updates']);
       assert.deepEqual(links.map(a=>a.href),['/','/mods/','/roadmap/','/community/','/resources/','/tools/','/updates/'].map(p=>base+p));
       const headerFit=await page.locator('.site-header').evaluate(el=>el.scrollWidth<=document.documentElement.clientWidth+2);
       assert.ok(headerFit,'Header horizontal overflow');
       if(viewport.width<=760){
        await page.keyboard.press('Escape');await nav.waitFor({state:'hidden'});
        assert.equal(await menu.getAttribute('aria-expanded'),'false');
        assert.ok(await menu.evaluate(el=>document.activeElement===el),'Escape restores menu focus');
       }
       const id=path.match(/^\/tools\/([^/]+)\/$/)?.[1];
       if(id&&relatedTools[id]){
        const panel=page.locator('[data-related-tools="'+id+'"]');
        assert.ok(await panel.isVisible());assert.equal(await panel.getAttribute('open'),null);
        await panel.locator('summary').focus();await page.keyboard.press('Enter');
        await panel.locator('a').first().waitFor({state:'visible'});
        const actual=await panel.locator('a').evaluateAll(as=>as.map(a=>({id:a.dataset.relatedId,href:a.getAttribute('href'),target:a.target,rel:a.rel})));
        assert.deepEqual(actual,relatedTools[id].map(target=>({id:target,href:base+'/tools/'+target+'/',target:'_blank',rel:'noopener'})));
        assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'Related utilities overflow');
        await panel.locator('summary').click();
        assert.equal(await panel.getAttribute('open'),null);
       }
       const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+2);
       if(overflow)throw Error('Page horizontal overflow');
       report.results.push({browser:name,label:scenario,status:'passed'});
      }catch(e){report.results.push({browser:name,label:scenario,status:'failed',reason:e.message});failures.push(label+': '+e.message);console.error('FAIL '+failures.at(-1));}
     }
    }finally{await page.close();}
    console.log(name+' '+viewport.width+': reviewed '+paths.length+' routes');
   }
  }finally{await browser.close();}
 }
 assert.equal(failures.length,0,failures.join('\n'));
 console.log('Responsive site review passed: '+paths.length*dimensions.length*3+' route/viewport/browser combinations');
}finally{server.kill();report.status=report.results.length===paths.length*dimensions.length*3&&report.results.every(x=>x.status==='passed')?'passed':'failed';await mkdir('acceptance-report',{recursive:true});await writeFile('acceptance-report/responsive.json',JSON.stringify(report,null,2)+'\n');}
