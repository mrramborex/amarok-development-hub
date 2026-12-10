import assert from 'node:assert/strict';
import {readdir,stat,readFile,mkdir,writeFile} from 'node:fs/promises';
import {join,relative,extname} from 'node:path';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
const root=join(process.cwd(),'dist');
const base='/amarok-development-hub';
const out=join(process.cwd(),'performance-report');
const walk=async dir=>{const result=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())result.push(...await walk(p));else if(e.isFile())result.push({path:relative(root,p).replaceAll('\\','/'),bytes:(await stat(p)).size});}return result;};
const files=await walk(root);assert.ok(files.some(f=>f.path==='index.html'),'Build website first');
const groups={};for(const f of files){const key=f.path.split('/')[0];groups[key]=(groups[key]||0)+f.bytes;}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.xml':'application/xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2'};
const known=new Set(files.map(f=>f.path));
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://127.0.0.1');if(!url.pathname.startsWith(base+'/')){res.writeHead(404).end();return;}let p=decodeURIComponent(url.pathname.slice(base.length+1));if(p.endsWith('/')||!p)p+='index.html';if(!known.has(p)){res.writeHead(404).end();return;}const b=await readFile(join(root,p));res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream','Content-Length':b.length,'Cache-Control':'no-store'}).end(b);}catch{res.writeHead(500).end();}});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const origin='http://127.0.0.1:'+server.address().port;
const routes=['/','/mods/','/mods/mapping-assets/','/tools/','/tools/types-editor/','/tools/positions-editor/','/tools/classnames/','/tools/mapping-files/'];
const results=[];let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  for(const route of routes){
   const context=await browser.newContext({viewport,serviceWorkers:'block'});
   try{
    const page=await context.newPage();const blockedExternal=new Set(),httpErrors=[],pageErrors=[];
    await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();blockedExternal.add(u.hostname);return r.abort();});
    page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))httpErrors.push({url:new URL(r.url()).pathname,status:r.status()});});
    page.on('pageerror',e=>pageErrors.push(e.message));
    await page.addInitScript(()=>{window.__adhPerf={lcp:null,cls:0};try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__adhPerf.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__adhPerf.cls+=e.value;}).observe({type:'layout-shift',buffered:true});}catch{}});
    const response=await page.goto(origin+base+route,{waitUntil:'load',timeout:30000});assert.ok(response?.ok(),route+' HTTP status');
    await page.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{});
    const measurement=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];const r=performance.getEntriesByType('resource');return {domContentLoadedMs:n.domContentLoadedEventEnd,loadMs:n.loadEventEnd,observedLcpMs:window.__adhPerf.lcp,observedLayoutShift:window.__adhPerf.cls,documentBytes:n.encodedBodySize,resourceCount:r.length,resourceBytes:r.reduce((s,e)=>s+e.encodedBodySize,0),resources:r.map(e=>({path:new URL(e.name).pathname,type:e.initiatorType,bytes:e.encodedBodySize})).sort((a,b)=>b.bytes-a.bytes)};});
    results.push({route,viewport:viewport.width,...measurement,httpErrors,pageErrors,blockedExternal:[...blockedExternal]});
    console.log('PERF '+viewport.width+' '+route+' '+(measurement.documentBytes+measurement.resourceBytes)+' bytes; '+measurement.loadMs.toFixed(1)+' ms load; '+httpErrors.length+' local HTTP errors');
   }finally{await context.close();}
  }
 }
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
// Track actual encoded JS/CSS resource bytes separately; inline code stays in document bytes.
const assetKind=p=>/\.(?:m?js)$/.test(p)?'javascript':/\.css$/.test(p)?'stylesheet':null;
for(const r of results){
 r.codeResources={javascriptBytes:0,stylesheetBytes:0,javascriptCount:0,stylesheetCount:0};
 for(const asset of r.resources){const kind=assetKind(asset.path);if(kind){r.codeResources[kind+'Bytes']+=asset.bytes;r.codeResources[kind+'Count']++;}}
}
const codeInventory={javascriptBytes:0,stylesheetBytes:0,javascriptCount:0,stylesheetCount:0};
for(const file of files){const kind=assetKind(file.path);if(kind){codeInventory[kind+'Bytes']+=file.bytes;codeInventory[kind+'Count']++;}}
const report={schemaVersion:2,codeInventory,commit:process.env.GITHUB_SHA||null,method:'Cold browser contexts; local static dist server, uncompressed HTTP, external requests blocked, no network/CPU throttling. Observed LCP and layout shift are lab samples, not field Core Web Vitals.',inventory:{fileCount:files.length,totalBytes:files.reduce((s,f)=>s+f.bytes,0),groups,largest:files.sort((a,b)=>b.bytes-a.bytes).slice(0,30)},results};
await mkdir(out,{recursive:true});await writeFile(join(out,'baseline.json'),JSON.stringify(report,null,2)+'\n');
const md=['# Amarok performance audit','',report.method,'','Built files: '+report.inventory.fileCount,'Built bytes: '+report.inventory.totalBytes,'','| Viewport | Route | Document + resource bytes | Load ms | Local HTTP errors |','|---|---|---:|---:|---:|',...results.map(r=>'| '+r.viewport+' | '+r.route+' | '+(r.documentBytes+r.resourceBytes)+' | '+r.loadMs.toFixed(1)+' | '+r.httpErrors.length+' |')].join('\n')+'\n';
const codeSummary=['','## JavaScript and stylesheet resources','','External code resources only; inline script/style bytes are included in the document total.','', '| Viewport | Route | JS bytes | CSS bytes | JS requests | CSS requests |','|---|---|---:|---:|---:|---:|',...results.map(r=>'| '+r.viewport+' | '+r.route+' | '+r.codeResources.javascriptBytes+' | '+r.codeResources.stylesheetBytes+' | '+r.codeResources.javascriptCount+' | '+r.codeResources.stylesheetCount+' |'),'','Built JavaScript bytes: '+codeInventory.javascriptBytes,'Built stylesheet bytes: '+codeInventory.stylesheetBytes,''].join('\n');
await writeFile(join(out,'summary.md'),md+codeSummary);console.log(md+codeSummary);
assert.equal(results.length,16,'All audit samples recorded');
