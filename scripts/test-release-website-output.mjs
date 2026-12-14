import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,writeFile,appendFile} from 'node:fs/promises';
import {join,relative} from 'node:path';
import {relatedTools} from '../src/lib/related-tools.mjs';
const load=async n=>JSON.parse(await readFile('src/data/'+n+'.json','utf8'));
const projects=await load('projects'),community=await load('community-resources'),updates=await load('announcements');
const routes=['/','/mods/','/roadmap/','/community/','/resources/','/docs/','/changelog/','/updates/','/tools/',...Object.keys(relatedTools).map(id=>'/tools/'+id+'/'),...projects.map(p=>'/mods/'+p.slug+'/'),...community.map(p=>'/community/'+p.slug+'/'),...updates.map(p=>'/updates/'+p.slug+'/')];
assert.equal(new Set(routes).size,routes.length,'Duplicate expected routes');
const walk=async dir=>{const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())out.push(...await walk(p));else if(e.isFile()&&e.name.endsWith('.html'))out.push(relative('dist',p));}return out;};
const files=await walk('dist'),expected=routes.map(r=>r.slice(1)+'index.html'),issues=[],results=[];
for(const route of routes){
 const file=route.slice(1)+'index.html',errors=[];
 try{
 const html=await readFile(join('dist',file),'utf8');
 if(!/<title(?:\s[^>]*)?>[^<]+<\/title>/i.test(html))errors.push('Missing page title');
 if(!/<html\b[^>]*\blang=["']en(?:-[\w]+)?["']/i.test(html))errors.push('Missing English document language');
 if(!/<html\b[^>]*\bdata-theme=["']blue["']/i.test(html))errors.push('Glacier Blue identity missing');
 if(!/class=["'][^"']*\bmain-nav\b/.test(html))errors.push('Main navigation missing');
 if(!html.includes('/amarok-development-hub/branding/amarok-header.webp'))errors.push('Approved header logo missing');
 if(!html.includes('/amarok-development-hub/branding/amarok-favicon.png'))errors.push('Approved favicon missing');
 if(!html.includes('DEVELOPMENT PREVIEW'))errors.push('Preview identification missing');
 }catch(e){errors.push('Cannot read expected output: '+e.code);}
 results.push({route,file,status:errors.length?'failed':'passed',errors});
 issues.push(...errors.map(e=>route+': '+e));
}
for(const file of files)if(!expected.includes(file))issues.push('Unexpected built HTML page: '+file);
const report={schemaVersion:1,commit:process.env.GITHUB_SHA??null,status:issues.length?'failed':'passed',expectedRoutes:routes.length,builtPages:files.length,results,issues};
await mkdir('acceptance-report',{recursive:true});
await writeFile('acceptance-report/website-acceptance.json',JSON.stringify(report,null,2)+'\n');
const md=['## Release website output acceptance','','Status: **'+report.status+'**','Expected routes: '+routes.length,'Built HTML pages: '+files.length,'Passed routes: '+results.filter(r=>r.status==='passed').length,'',...issues.map(x=>'- '+x),'','Static output checks only; interactive and visual acceptance remain separate.',''].join('\n');
await writeFile('acceptance-report/website-acceptance.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);if(issues.length)process.exitCode=1;
