import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,mkdtemp,cp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {consolidate} from './consolidate-performance.mjs';
const load=async p=>JSON.parse(await readFile('config/'+p+'.json','utf8'));
const b=await load('performance-baseline'),r=await load('performance-budgets'),c=await load('code-budgets'),a=await load('asset-budgets'),commit='a'.repeat(40);
const base=x=>({schemaVersion:1,budgetId:x.id,commit,mode:x.mode,status:'passed',issues:[]});
const metric=l=>({actual:l.baseline,warning:l.warning,failure:l.failure,status:'passed'});
const fixture=()=>({route:{...base(r),results:r.samples.map(s=>({...s,totalBytes:s.baselineBytes,status:'passed'}))},code:{...base(c),routeStatus:'passed',checks:[...c.samples.flatMap(s=>['javascriptBytes','stylesheetBytes','javascriptCount','stylesheetCount'].map(m=>({scope:s.viewport+':'+s.route,metric:m,...metric(s[m])}))),...Object.keys(c.inventory).map(m=>({scope:'build',metric:m,...metric(c.inventory[m])}))]},asset:{...base(a),checks:[...a.terrains.map(t=>({name:t.id+' WebP',...metric(t.webp)})),... [['Combined WebP',a.combinedWebp],['Total build',a.build],['Combined catalog JSON',a.catalog.combined]].map(([name,l])=>({name,...metric(l)}))]}});

const root=await mkdtemp(join(tmpdir(),'adh-gate-'));
const script=resolve('scripts/performance-deployment-gate.mjs');
const cases=[
 ['healthy',()=>{},0],
 ['warning',x=>{const t=x.asset.checks[0];t.actual=t.warning+1;t.status=x.asset.status='warning';},0],
 ['oversized-resource',x=>{const t=x.asset.checks[0];t.actual=t.failure+1;t.status=x.asset.status='failed';},1],
 ['missing-report',x=>delete x.asset,1],
 ['wrong-commit',x=>x.code.commit='wrong',1],
 ['threshold-tampering',x=>x.route.results[0].failureBytes++,1],
 ['incomplete-checks',x=>x.code.checks.pop(),1],
 ['missing-summary',()=>{},1],
 ['corrupt-summary',()=>{},1]
];
const outcomes=[];
try{
 for(const [name,mutate,expected] of cases){
  const dir=join(root,name);await mkdir(join(dir,'performance-report'),{recursive:true});await cp('config',join(dir,'config'),{recursive:true});
  const x=fixture();mutate(x);
  for(const [id,report] of Object.entries(x))await writeFile(join(dir,'performance-report',id+'-budgets.json'),JSON.stringify(report));
  if(name!=='missing-summary')await writeFile(join(dir,'performance-report','performance-summary.json'),name==='corrupt-summary'?'invalid JSON':JSON.stringify(consolidate(x,commit,b)));
  const env={...process.env,GITHUB_SHA:commit};delete env.GITHUB_STEP_SUMMARY;
  const run=spawnSync(process.execPath,[script],{cwd:dir,env,encoding:'utf8',timeout:30000});
  assert.equal(run.status,expected,name+': '+run.stderr);
  const report=JSON.parse(await readFile(join(dir,'performance-report','deployment-gate.json'),'utf8'));
  assert.equal(report.status,expected?'blocked':'accepted',name);
  const md=await readFile(join(dir,'performance-report','deployment-gate.md'),'utf8');assert.ok(md.includes(report.status),name);
  outcomes.push({name,exitCode:run.status,status:report.status,diagnostics:true});
  console.log('Isolated gate '+name+': '+report.status+'; exit '+run.status+'; diagnostics retained');
 }
}finally{await rm(root,{recursive:true,force:true});}
await mkdir('acceptance-report',{recursive:true});await writeFile('acceptance-report/gate-process-tests.json',JSON.stringify({schemaVersion:1,commit:process.env.GITHUB_SHA??null,outcomes},null,2)+'\n');
console.log('Isolated deployment gate process tests: 9/9 PASS');
