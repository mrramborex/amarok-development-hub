import {readFile,readdir,mkdir,writeFile,appendFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export function actionRefs(files){
 const refs=new Set();for(const text of files)for(const m of text.matchAll(/^\s*(?:-\s*)?uses:\s*['"]?([\w.-]+\/[\w.-]+(?:\/[\w.-]+)*)@([\w.-]+)['"]?\s*(?:#.*)?$/gm))refs.add(m[1]+'@'+m[2]);return [...refs].sort();
}
export function lockIssues(manifest,lock,expected,actual,container){
 const issues=[];
 if(expected!==actual)issues.push('Lockfile checksum mismatch');
 if(lock.lockfileVersion!==3)issues.push('Unsupported lockfile version');
 for(const group of ['dependencies','devDependencies'])for(const [name,version] of Object.entries(manifest[group]||{}))if(lock.packages?.['']?.[group]?.[name]!==version||!lock.packages?.['node_modules/'+name]?.version)issues.push('Dependency mismatch: '+name);
 const pw=lock.packages?.['node_modules/playwright']?.version;
 if(!pw||!container.includes('mcr.microsoft.com/playwright:v'+pw+'-noble'))issues.push('Playwright container mismatch');
 return issues;
}
function npmReport(args){
 const r=spawnSync('npm',args,{encoding:'utf8',timeout:90000,maxBuffer:8*1024*1024,env:{...process.env,npm_config_fetch_retries:'0',npm_config_fetch_timeout:'30000'}});
 try{const data=JSON.parse(r.stdout);if(r.error||![0,1].includes(r.status)||data.error)return {status:'unavailable',reason:data.error?.summary||r.error?.message||'npm exit '+r.status};return {status:'available',data};}catch{return {status:'unavailable',reason:r.error?.message||'Invalid npm report; exit '+r.status};}
}
async function actionInfo(ref){
 const [name,version]=ref.split('@'),parts=name.split('/'),repo=parts.slice(0,2).join('/'),sub=parts.slice(2).join('/');
 try{
 const headers={Accept:'application/vnd.github+json',...(process.env.GITHUB_TOKEN?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{})};
 const get=async path=>{const r=await fetch('https://api.github.com/repos/'+repo+path,{headers,redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();};
 const release=await get('/releases/latest');
 const file=await get('/contents/'+(sub?sub+'/':'')+'action.yml?ref='+encodeURIComponent(version));
 const yaml=Buffer.from(file.content,'base64').toString('utf8');
 const runtime=yaml.match(/^\s*using:\s*['"]?([\w.-]+)/m)?.[1]||'unknown';
 return {ref,runtime,latestRelease:release.tag_name,reviewRequired:runtime==='node20'||(!!release.tag_name&&release.tag_name.match(/^v\d+/)?.[0]!==version.match(/^v\d+/)?.[0])};
 }catch(e){return {ref,status:'unverified',reason:e.message};}
}
async function main(){
 const dir='maintenance-report';await mkdir(dir,{recursive:true});
 const manifest=JSON.parse(await readFile('package.json','utf8')),raw=await readFile('package-lock.json'),lock=JSON.parse(raw);
 const names=(await readdir('.github/workflows')).filter(n=>/\.ya?ml$/.test(n));
 const files=await Promise.all(names.map(n=>readFile('.github/workflows/'+n,'utf8')));
 const validator=files[names.indexOf('validate.yml')],browser=files[names.indexOf('browser-validation.yml')],audit=files[names.indexOf('performance-audit.yml')];
 const expected=validator.match(/echo "([a-f0-9]{64})  package-lock\.json"/)?.[1];
 const actual=createHash('sha256').update(raw).digest('hex');
 const issues=lockIssues(manifest,lock,expected,actual,browser).concat(lockIssues(manifest,lock,expected,actual,audit));
 const vulnerabilities=npmReport(['audit','--json','--package-lock-only','--ignore-scripts']);
 const productionVulnerabilities=npmReport(['audit','--json','--package-lock-only','--ignore-scripts','--omit=dev']);
 const outdated=npmReport(['outdated','--json','--ignore-scripts']);
 const actions=[];for(const ref of actionRefs(files))actions.push(await actionInfo(ref));
 const counts=vulnerabilities.data?.metadata?.vulnerabilities;
 const warnings=[];
 if(!counts)warnings.push('Vulnerability audit unavailable or incomplete');else if(counts.total>0)warnings.push('Dependency advisories require review: '+counts.total);
 if(outdated.status!=='available')warnings.push('Outdated dependency query unavailable');else if(Object.keys(outdated.data).length)warnings.push('Dependency upgrade candidates detected');
 if(actions.some(a=>a.reviewRequired||a.status==='unverified'))warnings.push('Action runtime or release candidates require review');
 const report={schemaVersion:1,commit:process.env.GITHUB_SHA,generatedAt:new Date().toISOString(),status:issues.length?'failed':warnings.length?'warning':'passed',lockfile:{expected,actual,entries:Object.keys(lock.packages).length-1},dependencies:Object.fromEntries(Object.keys({...manifest.dependencies,...manifest.devDependencies}).map(n=>[n,lock.packages?.['node_modules/'+n]?.version])),vulnerabilities,productionVulnerabilities,outdated,actions,issues:[...new Set(issues)],warnings};
 await writeFile(dir+'/dependency-health.json',JSON.stringify(report,null,2)+'\n');
 const triage=(audit)=>{const data=audit.data;return data?.metadata?.vulnerabilities&&data.vulnerabilities?Object.entries(data.vulnerabilities).map(([name,v])=>({name,severity:v.severity,direct:v.isDirect,range:v.range,fix:v.fixAvailable,advisories:v.via.filter(x=>typeof x==='object').map(x=>({title:x.title,url:x.url,range:x.range})),via:v.via.filter(x=>typeof x==='string')})):null;};
 const full=triage(vulnerabilities),production=triage(productionVulnerabilities);
 const security={schemaVersion:1,commit:report.commit,fullCounts:counts??null,productionCounts:productionVulnerabilities.data?.metadata?.vulnerabilities??null,full,production,actions,status:full&&production?'review-required':'unavailable'};
 await writeFile(dir+'/security-triage.json',JSON.stringify(security,null,2)+'\n');
 const compact=JSON.stringify(security);
 console.log('SECURITY_TRIAGE '+compact);
 const md=['## Dependency and workflow health','','Status: **'+report.status+'**','Lockfile checksum: '+(expected===actual?'verified':'mismatch'),'Action references: '+actions.length,'Vulnerability count: '+(counts?.total??'unavailable'),'',...report.issues.map(x=>'- Error: '+x),...warnings.map(x=>'- Warning: '+x),'','No automatic upgrades performed.',''].join('\n');
 await writeFile(dir+'/dependency-health.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);if(issues.length||!full||!production)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
