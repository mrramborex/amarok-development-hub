import {readFile,mkdir,writeFile,appendFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const key=s=>s.viewport+':'+s.route;
const integer=n=>Number.isSafeInteger(n)&&n>=0;
export function validateBudget(b,baseline){
 if(b?.schemaVersion!==1||baseline?.schemaVersion!==1||b.baselineId!==baseline.id||b.baselineCommit!==baseline.source?.commit||b.auditSchemaVersion!==2||b.mode!=='evaluation-only'||b.policy?.warningPercent!==5||b.policy?.failurePercent!==10||b.policy?.localHttpErrors!==0||b.policy?.pageErrors!==0)throw Error('Budget provenance or policy mismatch');
 if(!Array.isArray(b.samples)||!Array.isArray(baseline.samples)||b.samples.length!==16||baseline.samples.length!==16||new Set(b.samples.map(key)).size!==16||new Set(baseline.samples.map(key)).size!==16)throw Error('Incomplete or duplicate budget samples');
 for(const s of b.samples){
 const ref=baseline.samples.find(x=>key(x)===key(s));
 if(!ref||!integer(ref.totalBytes)||ref.totalBytes===0||s.baselineBytes!==ref.totalBytes||s.warningBytes!==Math.floor(ref.totalBytes*105/100)||s.failureBytes!==Math.floor(ref.totalBytes*110/100))throw Error('Invalid route budget: '+key(s));
 }
}
export function evaluate(audit,budget,baseline,expectedCommit){
 validateBudget(budget,baseline);
 const issues=[],results=[];
 if(audit?.schemaVersion!==2)issues.push('Invalid audit schema');
 if(!/^[a-f0-9]{40}$/.test(expectedCommit||'')||audit?.commit!==expectedCommit)issues.push('Audit commit mismatch');
 const samples=Array.isArray(audit?.results)?audit.results:[];
 if(samples.length!==16||new Set(samples.map(key)).size!==16)issues.push('Missing or duplicate audit samples');
 for(const b of budget.samples){
 const s=samples.find(x=>key(x)===key(b));let status='failed',totalBytes=null,reason=null;
 if(!s||!integer(s.documentBytes)||!integer(s.resourceBytes)||!integer(s.documentBytes+s.resourceBytes)||s.documentBytes===0||!Array.isArray(s.httpErrors)||!Array.isArray(s.pageErrors))reason='Missing or invalid measurement';
 else{
 totalBytes=s.documentBytes+s.resourceBytes;
 if(s.httpErrors.length||s.pageErrors.length)reason='Local HTTP or page errors detected';
 else status=totalBytes>b.failureBytes?'failed':totalBytes>b.warningBytes?'warning':'passed';
 }
 if(reason)issues.push(key(b)+': '+reason);
 results.push({...b,totalBytes,status,reason,growthPercent:totalBytes===null?null:Number((100*(totalBytes/b.baselineBytes-1)).toFixed(2))});
 }
 for(const s of samples)if(!budget.samples.some(b=>key(b)===key(s)))issues.push('Unexpected audit sample: '+key(s));
 return {schemaVersion:1,budgetId:budget.id,commit:expectedCommit,mode:budget.mode,status:issues.length||results.some(s=>s.status==='failed')?'failed':results.some(s=>s.status==='warning')?'warning':'passed',results,issues};
}
async function main(){
 const load=async p=>JSON.parse(await readFile(p,'utf8'));
 const baseline=await load('config/performance-baseline.json'),budget=await load('config/performance-budgets.json');
 validateBudget(budget,baseline);
 if(process.argv.includes('--validate')){console.log('Performance budget configuration: 16/16 samples verified');return;}
 const report=evaluate(await load('performance-report/baseline.json'),budget,baseline,process.env.GITHUB_SHA);
 await mkdir('performance-report',{recursive:true});
 await writeFile('performance-report/route-budgets.json',JSON.stringify(report,null,2)+'\n');
 const md=['## Route performance budgets','','Status: **'+report.status+'** (evaluation only)','','| Viewport | Route | Actual bytes | Warning limit | Failure limit | Status |','|---|---|---:|---:|---:|---|',...report.results.map(s=>'| '+s.viewport+' | '+s.route+' | '+(s.totalBytes??'unverified')+' | '+s.warningBytes+' | '+s.failureBytes+' | '+s.status+' |'),' ',...report.issues.map(s=>'- '+s),'','Deployment enforcement is not enabled in this phase.',''].join('\n');
 await writeFile('performance-report/route-budgets.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
