import { astroCli } from './astro-cli.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {chromium,firefox,webkit} from 'playwright';
const load=async n=>JSON.parse(await readFile('src/data/'+n+'.json','utf8'));
const projects=await load('projects'),news=await load('announcements'),audiences=await load('community-resources');
const base='/amarok-development-hub',origin='http://127.0.0.1:4334';
const server=spawn(process.execPath,[astroCli,'dev','--host','127.0.0.1','--port','4334'],{env:{...process.env,ADH_BASE:base},stdio:'inherit'});
const report={schemaVersion:1,commit:process.env.GITHUB_SHA??null,results:[]};
try{
 let ready=false;for(let i=0;i<60;i++){try{if((await fetch(origin+base+'/')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}assert.ok(ready,'Public acceptance server ready');
 for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
 const browser=await engine.launch();try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(8000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const go=async path=>{assert.ok((await page.goto(origin+base+path,{waitUntil:'load'}))?.ok(),path);};
 const test=async (label,fn)=>{try{await fn();report.results.push({browser:name,label,status:'passed'});}catch(e){report.results.push({browser:name,label,status:'failed',reason:e.message});}console.log(name+' '+label+': '+report.results.at(-1).status);};
 const count=async (selector,n)=>{await page.waitForFunction(({selector,n})=>document.querySelectorAll(selector+':not([hidden])').length===n,{selector,n});};
 await test('Homepage navigation',async()=>{await go('/');assert.equal(await page.locator('.main-nav a').count(),7);await page.locator('.main-nav a[href="'+base+'/mods/"]').click();await page.waitForURL(origin+base+'/mods/');});
 await test('Project inventory',async()=>{await go('/mods/');assert.equal(await page.locator('.library-card').count(),projects.length);});
 await test('Project search',async()=>{await go('/mods/');await page.locator('#lib-search').fill(projects[0].name);await count('.library-card',projects.filter(p=>projects[0].name.toLowerCase().split(/\s+/).every(word=>[p.id,p.name,p.category,p.description,p.showcase,p.status].join(' ').toLowerCase().includes(word))).length);assert.ok(await page.locator('.library-card:not([hidden])').count()>0);});
 await test('Project empty and reset',async()=>{await go('/mods/');await page.locator('#lib-search').fill('zzzz-adh-no-match-999');await count('.library-card',0);await page.locator('#lib-empty').waitFor({state:'visible'});await page.locator('#lib-reset').click();await count('.library-card',projects.length);});
 await test('Project category filter',async()=>{await go('/mods/');await page.locator('#lib-category').selectOption(projects[0].category);await count('.library-card',projects.filter(p=>p.category===projects[0].category).length);});
 await test('Project status filter',async()=>{await go('/mods/');await page.locator('#lib-status').selectOption('released');await count('.library-card',projects.filter(p=>p.stage==='released').length);});
 await test('Project type filter',async()=>{await go('/mods/');await page.locator('#lib-type').selectOption(projects[0].type);await count('.library-card',projects.filter(p=>p.type===projects[0].type).length);});
 await test('Project name sorting',async()=>{await go('/mods/');await page.locator('#lib-sort').selectOption('az');const names=await page.locator('.library-card').evaluateAll(xs=>xs.map(x=>x.dataset.name));assert.deepEqual(names,await page.evaluate(xs=>[...xs].sort((a,b)=>a.localeCompare(b)),names));});
 await test('All project detail identities and Workshop links',async()=>{for(const p of projects){await go('/mods/'+p.slug+'/');assert.equal((await page.locator('main h1').textContent()).trim(),p.name);assert.equal(await page.locator('#documentation').count(),1);assert.equal(await page.locator('#changelog').count(),1);if(p.url)assert.ok(await page.locator('main a[href="'+p.url+'"]').count()>0);else assert.equal(await page.locator('main a[href*="steamcommunity.com/sharedfiles/filedetails"]').count(),0);}});
 await test('Documentation registry links',async()=>{await go('/docs/');for(const p of projects)assert.equal(await page.locator('main a[href="'+base+'/mods/'+p.slug+'/#documentation"]').count(),1);});
 await test('Community audience links',async()=>{await go('/community/');for(const a of audiences){assert.ok(await page.locator('main a[href="'+base+'/community/'+a.slug+'/"]').count()>0);await go('/community/'+a.slug+'/');assert.ok(await page.locator('main h1').count());await go('/community/');}});
 await test('Announcement inventory and filter',async()=>{await go('/updates/');assert.equal(await page.locator('.news-card').count(),news.length);await page.locator('#news-project').selectOption(news[0].projectId);await count('.news-card',news.filter(n=>n.projectId===news[0].projectId).length);await page.locator('#news-reset').click();await count('.news-card',news.length);});
 await test('Announcement empty state',async()=>{await go('/updates/');await page.locator('#news-search').fill('zzzz-adh-no-match-999');await count('.news-card',0);await page.locator('#news-empty').waitFor({state:'visible'});await page.locator('#news-reset').click();await count('.news-card',news.length);});
 await test('Announcement detail links',async()=>{await go('/updates/');for(const n of news)assert.ok(await page.locator('main a[href="'+base+'/updates/'+n.slug+'/"]').count()>0);for(const n of news){await go('/updates/'+n.slug+'/');assert.equal((await page.locator('main h1').textContent()).trim(),n.title);}});
 await test('Roadmap resources and changelog',async()=>{for(const path of ['/roadmap/','/resources/','/changelog/']){await go(path);assert.equal(await page.locator('main h1').count(),1);assert.ok(await page.locator('main a').count()>0);}});
 }finally{await browser.close();}
 }
}finally{server.kill();report.status=report.results.length===45&&report.results.every(x=>x.status==='passed')?'passed':'failed';await mkdir('acceptance-report',{recursive:true});await writeFile('acceptance-report/public-website.json',JSON.stringify(report,null,2)+'\n');console.log('Public website acceptance: '+report.results.filter(x=>x.status==='passed').length+'/'+45+' PASS');}
assert.equal(report.status,'passed',JSON.stringify(report.results.filter(x=>x.status==='failed')));
