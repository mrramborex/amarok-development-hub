import {readFile,mkdir,writeFile,appendFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const suites=[
 {name:'Public website',file:'public-website.json',expected:45},
 {name:'XML utilities',file:'xml-utilities.json',expected:24},
 {name:'Terrain interface',file:'terrain-interface.json',expected:21},
 {name:'Mapping toolkit',file:'mapping-toolkit.json',expected:3},
 {name:'Responsive website',file:'responsive.json',expected:459}
];
const engines=['chromium','firefox','webkit'];
const compact=s=>String(s??'Unspecified failure').replace(/\s+/g,' ').trim().slice(0,240);
export async function summarize(dir,commit=null){
 const results=[];
 for(const suite of suites){
  const entry={name:suite.name,expected:suite.expected,passed:0,failed:0,status:'not-run',issues:[]};
  let raw;
  try{raw=await readFile(resolve(dir,suite.file),'utf8');}
  catch(e){if(e.code!=='ENOENT'){entry.status='invalid';entry.issues.push({reason:compact(e.message)});}results.push(entry);continue;}
  try{
   const r=JSON.parse(raw);
   if(r.schemaVersion!==1||!Array.isArray(r.results)||(commit&&r.commit!==commit))throw Error('Wrong report schema or commit');
   const keys=new Set(),counts=Object.fromEntries(engines.map(e=>[e,0])),groups=new Map();
   for(const x of r.results){
    if(!engines.includes(x.browser)||typeof x.label!=='string'||!x.label||!['passed','failed'].includes(x.status))throw Error('Invalid scenario record');
    const key=JSON.stringify([x.browser,x.label]);if(keys.has(key))throw Error('Duplicate scenario record');keys.add(key);counts[x.browser]++;
    if(x.status==='passed')entry.passed++;
    else{
     entry.failed++;
     const reason=compact(x.reason),groupKey=JSON.stringify([x.label,reason]);let g=groups.get(groupKey);
     if(!g){g={scenario:x.label,reason,browsers:[]};groups.set(groupKey,g);}g.browsers.push(x.browser);
    }
   }
   entry.issues=[...groups.values()];
   const complete=r.results.length===suite.expected&&engines.every(e=>counts[e]===suite.expected/3);
   if(!complete){entry.status='incomplete';entry.issues.push({reason:'Expected '+suite.expected+' scenarios, including '+suite.expected/3+' per browser; observed '+r.results.length+'.'});}
   else if(entry.failed===0&&r.status==='passed')entry.status='passed';
   else if(entry.failed>0&&r.status==='failed')entry.status='failed';
   else{entry.status='invalid';entry.issues.push({reason:'Summary status disagrees with scenario results'});}
  }catch(e){entry.status='invalid';entry.issues.push({reason:compact(e.message)});}
  results.push(entry);
 }
 return {schemaVersion:1,commit,status:results.every(r=>r.status==='passed')?'passed':'attention',suites:results};
}
const safe=s=>String(s).replace(/[\r\n|]/g,' ').replace(/[<>]/g,'').replace(/[\x60]/g,"'");
export function markdown(r){
 const lines=['## Compact release acceptance','', 'Commit: '+safe(r.commit??'local / unspecified'),'', '| Suite | Passed | Status |','| --- | ---: | --- |'];
 for(const s of r.suites){lines.push('| '+safe(s.name)+' | '+s.passed+'/'+s.expected+' | '+s.status.toUpperCase()+' |');}
 lines.push('','Only failures or incomplete evidence:');
 let n=0;
 for(const s of r.suites){
  if(s.status==='not-run'){lines.push('- '+s.name+': no report produced.');n++;}
  for(const i of s.issues){lines.push('- '+safe(s.name)+(i.scenario?' / '+safe(i.scenario):'')+(i.browsers?' ['+i.browsers.join(', ')+']':'')+': '+safe(i.reason));n++;}
 }
 if(!n)lines.push('- None.');
 lines.push('','Full reports are retained in the acceptance artifact. This summary does not replace other build, browser or deployment gates.','');
 return lines.join('\n');
}
async function main(){
 const dir=resolve(process.argv[2]??'acceptance-report'),commit=process.env.GITHUB_SHA??null;
 const r=await summarize(dir,commit);const md=markdown(r);await mkdir(dir,{recursive:true});
 await writeFile(resolve(dir,'compact-release-summary.json'),JSON.stringify(r,null,2)+'\n');
 await writeFile(resolve(dir,'compact-release-summary.md'),md);
 if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md+'\n');
 console.log(md);
 if(r.status!=='passed')process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
