import {readFile,writeFile,mkdir,appendFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {checkClassname} from '../src/lib/classname-registry.mjs';
const upstream='BohemiaInteractive/DayZ-Central-Economy';
const api='https://api.github.com/repos/'+upstream;
export function compareNames(before,after){
 const a=new Set(before),b=new Set(after);
 const added=[...b].filter(n=>!a.has(n)).sort(),removed=[...a].filter(n=>!b.has(n)).sort();
 const caseChanges=[];
 for(const n of removed){const matches=added.filter(x=>x.toLowerCase()===n.toLowerCase());if(matches.length)caseChanges.push({before:n,after:matches});}
 return {added,removed,caseChanges,duplicates:after.length-b.size,distinct:b.size};
}
export function parseNames(bytes,file){
 const xml=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/<!--[\s\S]*?-->/g,'');
 if(/<!DOCTYPE\b|<!ENTITY\b/i.test(xml))throw Error('Unsupported declaration');
 const tag=file==='types.xml'?'type':'group',root=file==='types.xml'?'types':'prototype';
 if(!new RegExp('<'+root+'(?:\\s[^>]*|)>').test(xml))throw Error('Unexpected source root');
 const names=[],invalid=[];
 for(const m of xml.matchAll(new RegExp('<'+tag+'\\s+([^>]*?)>','g'))){
 const attr=m[1].match(/(?:^|\s)name\s*=\s*["']([^"']*)["']/);
 if(!attr||checkClassname(attr[1]))invalid.push(attr?.[1]??'(missing name)');else names.push(attr[1]);
 }
 if(!names.length)throw Error('No valid names extracted');
 return {names,invalid};
}
async function request(url,max,json=false){
 const auth=json&&new URL(url).origin==='https://api.github.com'&&process.env.GITHUB_TOKEN?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{};
 const res=await fetch(url,{headers:{...auth,Accept:json?'application/vnd.github+json':'application/octet-stream','User-Agent':'Amarok-Development-Hub-maintenance'},redirect:'error',signal:AbortSignal.timeout(45000)});
 if(!res.ok)throw Error('HTTP '+res.status+' for '+url+(res.headers.get('x-ratelimit-remaining')==='0'?' (API quota exhausted)':''));
 const reader=res.body.getReader();let size=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max)throw Error('Response exceeds limit');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
 const bytes=Buffer.concat(chunks);return json?JSON.parse(bytes.toString('utf8')):bytes;
}
async function main(){
 const dir='maintenance-report';await mkdir(dir,{recursive:true});
 const report={schemaVersion:1,commit:process.env.GITHUB_SHA??null,generatedAt:new Date().toISOString(),status:'failed',acceptedRevision:null,candidateRevision:null,sources:[],issues:[]};
 try{
 const baseline=JSON.parse(await readFile('public/classnames/vanilla.json','utf8'));
 if(!/^[a-f0-9]{40}$/.test(baseline.revision)||baseline.report.length!==8||baseline.report.some(s=>s.status!=='verified')||new Set(baseline.report.map(s=>s.sourceId)).size!==8)throw Error('Accepted source acquisition incomplete');
 report.acceptedRevision=baseline.revision;
 const repo=await request(api,1024*1024,true);
 const tip=await request(api+'/commits/'+encodeURIComponent(repo.default_branch),2*1024*1024,true);
 if(!/^[a-f0-9]{40}$/.test(tip.sha))throw Error('Invalid upstream revision');
 report.candidateRevision=tip.sha;
 const tree=await request(api+'/git/trees/'+tip.commit.tree.sha+'?recursive=1',16*1024*1024,true);
 if(tree.truncated||!Array.isArray(tree.tree))throw Error('Incomplete upstream tree');
 for(const source of baseline.report){
 const entry={sourceId:source.sourceId,acceptedBlob:source.sha,status:'unavailable'};
 try{
 const blob=tree.tree.find(t=>t.path===source.path&&t.type==='blob');
 if(!blob||!Number.isInteger(blob.size)||blob.size<1||blob.size>8*1024*1024||!/^[a-f0-9]{40}$/.test(blob.sha))throw Error('Missing or invalid candidate blob');
 entry.candidateBlob=blob.sha;
 const before=baseline.records.filter(r=>r.sourceId===source.sourceId).map(r=>r.name);
 if(before.length!==source.count)throw Error('Accepted record count mismatch');
 let parsed;
 if(blob.sha===source.sha){if(blob.size!==source.bytes)throw Error('Unchanged blob size mismatch');parsed={names:before,invalid:null};}
 else{
 const bytes=await request('https://raw.githubusercontent.com/'+upstream+'/'+tip.sha+'/'+source.path,8*1024*1024);
 if(bytes.length!==blob.size||createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==blob.sha)throw Error('Candidate blob integrity mismatch');
 parsed=parseNames(bytes,source.file);
 }
 Object.assign(entry,compareNames(before,parsed.names),{status:blob.sha===source.sha?'unchanged':'changed',invalid:parsed.invalid,acceptedSkipped:source.skipped});
 }catch(e){entry.reason=e.message;report.issues.push(source.sourceId+': '+e.message);}
 report.sources.push(entry);
 }
 report.status=report.issues.length?'failed':report.sources.some(s=>s.status==='changed')?'review-required':'unchanged';
 }catch(e){report.issues.push(e.message);}
 await writeFile(dir+'/classname-maintenance.json',JSON.stringify(report,null,2)+'\n');
 const md=['## Official classname revision monitoring','','Status: **'+report.status+'**','Accepted revision: '+report.acceptedRevision,'Candidate revision: '+report.candidateRevision,'',...report.sources.map(s=>'- '+s.sourceId+': '+s.status+'; added '+(s.added?.length??'?')+', removed '+(s.removed?.length??'?')+', case changes '+(s.caseChanges?.length??'?')),'',...report.issues.map(s=>'- '+String(s).replace(/[\r\n<>]/g,' ')),'','Candidate report only; no accepted database modifications.',''].join('\n');
 await writeFile(dir+'/classname-maintenance.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);if(report.status==='failed')process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
