import {readFile,mkdir,writeFile,appendFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const definitions=[
 ['route','route-budgets.json','ADH-PERF-BUDGET-01','results',16],
 ['code','code-budgets.json','ADH-CODE-BUDGET-01','checks',66],
 ['asset','asset-budgets.json','ADH-ASSET-BUDGET-01','checks',7]
];
const statuses=['passed','warning','failed'];
const assetNames=['chernarusplus WebP','enoch WebP','sakhal WebP','nasdara WebP','Combined WebP','Total build','Combined catalog JSON'];
const routeKey=s=>s.viewport+':'+s.route;
const codeKey=s=>s.scope+':'+s.metric;
const rank=s=>statuses.indexOf(s);
export function consolidate(reports,commit,baseline){
 const issues=[],sections=[],checks=[];
 const routes=baseline.samples.map(routeKey);
 const expected={route:routes,code:[...routes.flatMap(r=>['javascriptBytes','stylesheetBytes','javascriptCount','stylesheetCount'].map(m=>r+':'+m)),'build:javascriptBytes','build:stylesheetBytes'],asset:assetNames};
 if(!/^[a-f0-9]{40}$/.test(commit||''))issues.push('Invalid expected commit');
 for(const [id,file,budgetId,field,count] of definitions){
  const r=reports[id],errors=[];
  if(!r||r.schemaVersion!==1||r.budgetId!==budgetId||r.commit!==commit||r.mode!=='evaluation-only'||!statuses.includes(r.status)||!Array.isArray(r[field])||!Array.isArray(r.issues)){issues.push(id+': missing or invalid report');sections.push({id,file,status:'failed',count:0});continue;}
  const regular=r[field].filter(c=>id!=='asset'||c.name!=='Catalog coverage decline');
  const keys=regular.map(id==='route'?routeKey:id==='code'?codeKey:c=>c.name);
  if(regular.length!==count||new Set(keys).size!==count||expected[id].some(k=>!keys.includes(k)))errors.push('Missing, duplicate or unexpected checks');
  if(id==='asset'&&r[field].length>regular.length+1)errors.push('Duplicate coverage warnings');
  for(const c of r[field]){
   if(!statuses.includes(c.status)){errors.push('Invalid check status');continue;}
   const label=id==='route'?routeKey(c):id==='code'?codeKey(c):c.name;
   const actual=id==='route'?c.totalBytes:c.actual,warn=id==='route'?c.warningBytes:c.warning,fail=id==='route'?c.failureBytes:c.failure;
   if(id!=='asset'||c.name!=='Catalog coverage decline'){
    if(![actual,warn,fail].every(n=>Number.isSafeInteger(n)&&n>=0)||warn>fail){if(c.status!=='failed')errors.push('Invalid numeric evidence: '+label);}
    else if(rank(c.status)<rank(actual>fail?'failed':actual>warn?'warning':'passed'))errors.push('Understated check severity: '+label);
   }else if(c.status!=='warning')errors.push('Invalid coverage warning');
   checks.push({section:id,label,status:c.status,actual:actual??null,warning:warn??null,failure:fail??null});
  }
  const required=Math.max(0,...r[field].map(c=>rank(c.status)),r.issues.length?2:0,id==='code'?rank(r.routeStatus):0);
  if(rank(r.status)<required)errors.push('Understated report severity');
  if(id==='code'&&r.routeStatus!==reports.route?.status)errors.push('Route status disagreement');
  issues.push(...errors.map(e=>id+': '+e),...r.issues.map(e=>id+': '+String(e)));
  sections.push({id,file,status:errors.length?'failed':r.status,count:regular.length});
 }
 const counts=Object.fromEntries(statuses.map(s=>[s,checks.filter(c=>c.status===s).length]));
 const status=issues.length||sections.some(s=>s.status==='failed')?'failed':sections.some(s=>s.status==='warning')?'warning':'passed';
 return {schemaVersion:1,commit,mode:'evaluation-only',status,sections,regularChecks:sections.reduce((n,s)=>n+s.count,0),counts,checks,issues};
}
async function main(){
 const load=async p=>JSON.parse(await readFile(p,'utf8'));
 const baseline=await load('config/performance-baseline.json'),reports={};
 for(const [id,file] of definitions){try{reports[id]=await load('performance-report/'+file);}catch{reports[id]=null;}}
 const r=consolidate(reports,process.env.GITHUB_SHA,baseline);
 await mkdir('performance-report',{recursive:true});
 await writeFile('performance-report/performance-summary.json',JSON.stringify(r,null,2)+'\n');
 const md=['# Consolidated performance assessment','','Status: **'+r.status+'** (evaluation only)','Commit: '+r.commit,'Regular budget checks: '+r.regularChecks+'/89','Passed: '+r.counts.passed+'; warnings: '+r.counts.warning+'; failed: '+r.counts.failed,'','| Section | Status | Regular checks |','|---|---|---:|',...r.sections.map(s=>'| '+s.id+' | '+s.status+' | '+s.count+' |'),'','## Regression details',...r.checks.filter(c=>c.status!=='passed').map(c=>'- '+c.section+': '+c.label+' — '+c.status),...r.issues.map(x=>'- '+x.replace(/[\r\n<>]/g,' ')),'','Assessment feeds a separate mandatory deployment gate.',''].join('\n');
 await writeFile('performance-report/performance-summary.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
