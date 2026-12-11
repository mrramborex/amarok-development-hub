import {readFile,mkdir,writeFile,appendFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {evaluate as evaluateRoutes} from './evaluate-route-budgets.mjs';
const metrics=['javascriptBytes','stylesheetBytes','javascriptCount','stylesheetCount'];
const inventoryMetrics=metrics.slice(0,2);
const key=s=>s.viewport+':'+s.route;
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const limits=(n,k)=>({baseline:n,warning:k.endsWith('Bytes')?Math.floor(n*105/100):n,failure:k.endsWith('Bytes')?Math.floor(n*110/100):k==='javascriptCount'&&n===0?0:n+1});
function validLimit(actual,n,k){
 if(!integer(n)||!actual)return false;
 const ref=limits(n,k);return Object.keys(ref).every(p=>actual[p]===ref[p]);
}
export function validateCodeBudget(config,baseline){
 if(config?.schemaVersion!==1||config.baselineId!==baseline?.id||config.baselineCommit!==baseline?.source?.commit||config.mode!=='evaluation-only'||config.auditSchemaVersion!==2)throw Error('Code budget provenance mismatch');
 if(!Array.isArray(config.samples)||config.samples.length!==16||!Array.isArray(baseline.samples)||baseline.samples.length!==16||new Set(config.samples.map(key)).size!==16||new Set(baseline.samples.map(key)).size!==16)throw Error('Incomplete or duplicate code budget samples');
 for(const k of inventoryMetrics)if(!validLimit(config.inventory?.[k],baseline.inventory?.[k],k))throw Error('Invalid inventory budget: '+k);
 for(const s of config.samples){
 const ref=baseline.samples.find(x=>key(x)===key(s));
 if(!ref||metrics.some(k=>!validLimit(s[k],ref[k],k)))throw Error('Invalid code budget: '+key(s));
 }
}
function compare(actual,limit,metric,scope){
 const status=!integer(actual)?'failed':actual>limit.failure?'failed':actual>limit.warning?'warning':'passed';
 return {scope,metric,...limit,actual:integer(actual)?actual:null,status,reason:integer(actual)?null:'Missing or invalid metric'};
}
export function evaluateCode(audit,config,baseline,routeBudget,commit){
 validateCodeBudget(config,baseline);
 const routeResult=evaluateRoutes(audit,routeBudget,baseline,commit);
 const issues=[...routeResult.issues],checks=[];
 const rows=Array.isArray(audit?.results)?audit.results:[];
 for(const s of config.samples){
 const observed=rows.find(x=>key(x)===key(s))?.codeResources;
 for(const k of metrics)checks.push(compare(observed?.[k],s[k],k,key(s)));
 if(observed&&integer(observed.javascriptBytes)&&integer(observed.javascriptCount)&&observed.javascriptBytes>0&&observed.javascriptCount===0)issues.push(key(s)+': inconsistent JavaScript byte/count measurement');
 if(observed&&integer(observed.stylesheetBytes)&&integer(observed.stylesheetCount)&&observed.stylesheetBytes>0&&observed.stylesheetCount===0)issues.push(key(s)+': inconsistent stylesheet byte/count measurement');
 }
 for(const k of inventoryMetrics)checks.push(compare(audit?.codeInventory?.[k],config.inventory[k],k,'build'));
 const status=routeResult.status==='failed'||issues.length||checks.some(x=>x.status==='failed')?'failed':routeResult.status==='warning'||checks.some(x=>x.status==='warning')?'warning':'passed';
 return {schemaVersion:1,budgetId:config.id,commit,mode:config.mode,status,routeStatus:routeResult.status,checks,issues};
}
async function main(){
 const load=async p=>JSON.parse(await readFile(p,'utf8'));
 const config=await load('config/code-budgets.json'),baseline=await load('config/performance-baseline.json');
 validateCodeBudget(config,baseline);
 if(process.argv.includes('--validate')){console.log('Code budget configuration: 16/16 samples and 2 inventory limits verified');return;}
 const report=evaluateCode(await load('performance-report/baseline.json'),config,baseline,await load('config/performance-budgets.json'),process.env.GITHUB_SHA);
 await mkdir('performance-report',{recursive:true});
 await writeFile('performance-report/code-budgets.json',JSON.stringify(report,null,2)+'\n');
 const md=['## JavaScript and CSS budgets','','Status: **'+report.status+'** (evaluation only)','','Checks: '+report.checks.length,'Route budget status: '+report.routeStatus,'','| Scope | Metric | Actual | Warning limit | Failure limit | Status |','|---|---|---:|---:|---:|---|',...report.checks.map(c=>'| '+c.scope+' | '+c.metric+' | '+(c.actual??'unverified')+' | '+c.warning+' | '+c.failure+' | '+c.status+' |'),' ',...report.issues.map(x=>'- '+x),'','Deployment-blocking enforcement is not active.',''].join('\n');
 await writeFile('performance-report/code-budgets.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
