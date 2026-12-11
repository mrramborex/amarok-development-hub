import {readFile,mkdir,writeFile,appendFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export const sections=[
 ['assets','asset-maintenance.json',['passed','warning','failed']],
 ['classnames','classname-maintenance.json',['unchanged','review-required','failed']],
 ['terrain','terrain-maintenance.json',['passed','warning','failed']],
 ['dependencies','dependency-health.json',['passed','warning','failed']],
 ['workshop','workshop-maintenance.json',['passed','warning','review-required','failed']],
 ['links','site-links.json',['passed','warning','failed']]
];
export function consolidate(reports,commit,steps={}){
 const results=[],issues=[];
 for(const [id,file,allowed] of sections){
  const r=reports[id];let status='unverified',reason=null;
  if(!r||r.schemaVersion!==1||!allowed.includes(r.status))reason='Missing or invalid report';
  else if(r.commit!==commit)reason='Report commit missing or mismatched';
  else status=r.status==='unchanged'?'passed':r.status;
  if(reason)issues.push({section:id,priority:'high',detail:reason});
  if(status==='failed')issues.push({section:id,priority:'high',detail:'Subsystem reported failure'});
  if(status==='warning'||status==='review-required')issues.push({section:id,priority:id==='dependencies'?'high':'medium',detail:'Subsystem requires review; see '+file});
  results.push({id,file,status,reason});
 }
 for(const [name,outcome] of Object.entries(steps))if(outcome!=='success')issues.push({section:name,priority:'high',detail:'Workflow step: '+outcome});
 const a=reports.assets,c=reports.classnames,t=reports.terrain,d=reports.dependencies,w=reports.workshop,l=reports.links;
 const vulnerabilities=d?.vulnerabilities?.data?.metadata?.vulnerabilities??null;
 if(vulnerabilities?.total>0)issues.push({section:'dependencies',priority:'high',detail:vulnerabilities.total+' reported vulnerabilities; security triage required before release'});
 const metrics={officialSources:a?.official?.verified??null,providerRecords:a?.catalog?.stats?.providerRecords??null,imageAvailable:a?.images?.successfulChecks??a?.images?.successfulHeadChecks??null,imageSample:a?.images?.sampled??null,upstreamRevision:c?.candidateRevision??null,terrains:t?.terrains?.map(x=>({id:x.id,status:x.status}))??null,vulnerabilities,actions:d?.actions?.length??null,workshop:w?.items?.map(x=>({projectId:x.projectId,status:x.status,comparison:x.comparison?.status??null}))??null,pages:l?.pages??null,localReferences:l?.localReferences??null,localIssues:Array.isArray(l?.issues)?l.issues.length:null};
 const status=results.some(r=>['failed','unverified'].includes(r.status))||Object.values(steps).some(s=>s!=='success')?'failed':issues.length?'review-required':'passed';
 return {schemaVersion:1,commit,status,results,metrics,issues,steps};
}
async function main(){
 const dir='maintenance-report';await mkdir(dir,{recursive:true});
 const reports={};for(const [id,file] of sections){try{reports[id]=JSON.parse(await readFile(dir+'/'+file,'utf8'));}catch{reports[id]=null;}}
 const commit=process.env.GITHUB_SHA;
 const steps=JSON.parse(process.env.ADH_MAINTENANCE_STEPS||'{}');
 const r={generatedAt:new Date().toISOString(),...consolidate(reports,commit,steps)};
 await writeFile(dir+'/maintenance-summary.json',JSON.stringify(r,null,2)+'\n');
 const safe=x=>String(x).replace(/[\r\n<>|]/g,' ');
 const md=['# Amarok maintenance summary','','Status: **'+r.status+'**','Commit: '+safe(commit),'','| Subsystem | Status |','|---|---|',...r.results.map(x=>'| '+x.id+' | '+x.status+' |'),'','Official sources: '+(r.metrics.officialSources??'unverified')+'/8','Image availability: '+(r.metrics.imageAvailable??'?')+'/'+(r.metrics.imageSample??'?'),'Reported vulnerabilities: '+(r.metrics.vulnerabilities?.total??'unverified'),'Local link issues: '+(r.metrics.localIssues??'unverified'),'','## Review items',...r.issues.map(x=>'- '+safe(x.priority+': '+x.section+' — '+x.detail)),'','Release acceptance remains separate. No automatic resource or dependency updates.',''].join('\n');
 await writeFile(dir+'/maintenance-summary.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);if(r.status==='failed')process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
