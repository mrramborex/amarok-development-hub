import {mkdir,writeFile,appendFile} from 'node:fs/promises';
import {loadInputs,acquire,compareSnapshot} from './workshop-health.mjs';
const dir='maintenance-report';await mkdir(dir,{recursive:true});
const report={schemaVersion:1,commit:process.env.GITHUB_SHA??null,generatedAt:new Date().toISOString(),status:'failed',items:[],issues:[]};
try{
 const {items,old}=await loadInputs();
 for(const item of items){
  const result=await acquire(item);
  const comparison=result.status==='verified'?compareSnapshot(old.items[item.projectId],result.snapshot):null;
  report.items.push({projectId:item.projectId,itemId:item.itemId,...result,comparison});
  if(result.status!=='verified'||comparison?.status==='identity-mismatch')report.issues.push(item.projectId+': '+(result.reason||'Accepted identity mismatch'));
 }
 report.status=report.items.some(x=>x.comparison?.status==='identity-mismatch')?'failed':report.issues.length?'warning':report.items.some(x=>x.comparison?.status!=='unchanged')?'review-required':'passed';
}catch(e){report.issues.push(e.message);}
await writeFile(dir+'/workshop-maintenance.json',JSON.stringify(report,null,2)+'\n');
const md=['## Workshop metadata maintenance','','Status: **'+report.status+'**','Registered items assessed: '+report.items.length,'',...report.items.map(i=>'- '+i.projectId+' ('+i.itemId+'): '+i.status+'; '+(i.comparison?.status??'comparison unavailable')),'',...report.issues.map(x=>'- '+String(x).replace(/[\r\n<>]/g,' ')),'','Candidate report only. Accepted cache unchanged.',''].join('\n');
await writeFile(dir+'/workshop-maintenance.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);if(report.status==='failed')process.exitCode=1;
