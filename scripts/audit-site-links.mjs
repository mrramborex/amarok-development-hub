import {readdir,readFile,stat,mkdir,writeFile,appendFile} from 'node:fs/promises';
import {join,relative,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {probe,pool,rotatingSample} from './resource-probe.mjs';
const origin='https://mrramborex.github.io',base='/amarok-development-hub/';
export function classify(raw,page){
 if(!raw||/^(#|mailto:|tel:|data:|javascript:|blob:)/i.test(raw))return null;
 let u;try{u=new URL(raw.replaceAll('&amp;','&'),origin+base+page);}catch{return {kind:'invalid',raw};}
 if(!['http:','https:'].includes(u.protocol))return null;
 if(u.origin!==origin)return {kind:'external',url:u.href};
 if(!u.pathname.startsWith(base))return {kind:'outside-base',url:u.href};
 try{return {kind:'local',path:decodeURIComponent(u.pathname.slice(base.length)),url:u.href};}catch{return {kind:'invalid',raw};}
}
export function references(html){return [...html.matchAll(/<(a|img|script|link|source)\b[^>]*>/gi)].flatMap(m=>[...m[0].matchAll(/\s(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)].map(x=>x[2]??x[3]??x[4]));}
async function files(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())out.push(...await files(p));else if(e.isFile()&&p.endsWith('.html'))out.push(p);}return out;}
async function main(){
 const root=resolve('dist'),dir='maintenance-report';await mkdir(dir,{recursive:true});
 const pages=await files(root),issues=[],external=new Set(),seen=new Set();let local=0;
 for(const file of pages){const page=relative(root,file).split(sep).join('/');for(const raw of references(await readFile(file,'utf8'))){
  const ref=classify(raw,page);if(!ref)continue;
  const key=page+'|'+JSON.stringify(ref);if(seen.has(key))continue;seen.add(key);
  if(ref.kind==='external'){if(ref.url.startsWith('https://')&&!new URL(ref.url).username&&!new URL(ref.url).password&&['github.com','steamcommunity.com','discord.com','discord.gg','www.bohemia.net','dayz.com','community.bistudio.com','samsobjectfinder.com','www.dayz.com','store.steampowered.com','raw.githubusercontent.com'].includes(new URL(ref.url).hostname))external.add(ref.url);continue;}
  if(ref.kind!=='local'){issues.push({page,raw,state:ref.kind});continue;}
  local++;const p=resolve(root,ref.path);if(p!==root&&!p.startsWith(root+sep)){issues.push({page,raw,state:'outside-build'});continue;}
  let found=false;for(const candidate of [p,join(p,'index.html')]){try{if((await stat(candidate)).isFile()){found=true;break;}}catch{}}
  if(!found)issues.push({page,raw,state:'missing-local'});
 }}
 const sampled=rotatingSample([...external],24);const externalResults=process.env.ADH_EXTERNAL_LINK_AUDIT==='true'?await pool(sampled,async url=>({url,...await probe(url)})):[];
 const report={schemaVersion:1,commit:process.env.GITHUB_SHA, pages:pages.length,localReferences:local,issues,externalEligible:external.size,externalResults,status:!pages.length||issues.length?'failed':externalResults.some(r=>r.state!=='available')?'warning':'passed'};
 await writeFile(dir+'/site-links.json',JSON.stringify(report,null,2)+'\n');
 const md='## Website link audit\n\nStatus: **'+report.status+'**\n\nHTML pages: '+pages.length+'; local references: '+local+'; local issues: '+issues.length+'; external sampled: '+externalResults.length+'\n\n';
 await writeFile(dir+'/site-links.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);if(report.status==='failed')process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
