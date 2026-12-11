import {readFile,mkdir,writeFile,appendFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const expected=['chernarusplus','enoch','sakhal','nasdara'].flatMap(t=>['types.xml','mapgroupproto.xml'].map(f=>t+':'+f));
export function assess({vanilla,catalog,images,steps={}}){
 const issues=[];
 const issue=(severity,code,detail)=>issues.push({severity,code,detail});
 const sources=Array.isArray(vanilla?.report)?vanilla.report:[];
 const verified=expected.filter(id=>sources.filter(s=>s.sourceId===id&&s.status==='verified'&&Number.isInteger(s.count)&&s.count>0).length===1);
 if(verified.length!==expected.length||sources.length!==expected.length||new Set(sources.map(s=>s.sourceId)).size!==expected.length)issue('error','official-coverage','Verified '+verified.length+'/8 expected official sources; expected exactly eight distinct source entries');
 const official=Array.isArray(vanilla?.records)?vanilla.records:[];
 if(!official.length||official.some(r=>!verified.includes(r.sourceId))||verified.some(id=>official.filter(r=>r.sourceId===id).length!==sources.find(s=>s.sourceId===id)?.count))issue('error','official-records','Official records missing or inconsistent with source counts');
 const records=Array.isArray(catalog?.records)?catalog.records:[];
 const stats=catalog?.stats;
 if(!catalog||catalog.sourceStatus==='unavailable'||!records.length)issue('error','catalog-unavailable',catalog?.reason||'Provider catalog missing or empty');
 if(!stats||stats.providerRecords!==records.length||stats.officialNames!==new Set(official.map(r=>r.name)).size||catalog?.officialSourcesVerified!==verified.length)issue('error','catalog-coverage','Catalog statistics inconsistent with acquired records');
 if(stats&&(!Number.isInteger(stats.exactNames)||!Number.isInteger(stats.uniqueImageMatches)||stats.exactNames<=0||stats.uniqueImageMatches<=0||stats.uniqueImageMatches>stats.exactNames||stats.exactNames>stats.officialNames))issue('error','catalog-matching','Exact-name or image coverage invalid');
 if(stats&&Number.isInteger(stats.exactNames)&&stats.exactNames<3003)issue('warning','coverage-change','Exact-name matches below observed reference of 3003; review changes, do not replace accepted assets automatically');
 if(catalog?.rejectedImages>0)issue('warning','rejected-images',catalog.rejectedImages+' unapproved image references excluded');
 const successful=images?.successfulChecks??images?.successfulHeadChecks;
 if(!images||!Number.isInteger(images.sampled)||images.sampled<1||!Number.isInteger(successful)||successful<0||successful>images.sampled||!Array.isArray(images.issues)||images.issues.length!==images.sampled-successful)issue('error','image-audit-missing','Image sample report missing or inconsistent');
 else if(successful===0)issue('error','image-sample-unavailable','No sampled image passed availability checks; provider issue requires investigation');
 else if(images.issues.length)issue('warning','image-sample-issues',images.issues.length+' sampled image checks unsuccessful; see missing/transient/unverified classifications');
 for(const [name,outcome] of Object.entries(steps))if(outcome!=='success')issue('error','step-'+name,'Maintenance step outcome: '+outcome);
 return {schemaVersion:1,status:issues.some(i=>i.severity==='error')?'failed':issues.length?'warning':'passed',official:{revision:vanilla?.revision??null,expected:8,verified:verified.length,records:official.length,missing:expected.filter(id=>!verified.includes(id)),sources},catalog:{provider:catalog?.provider??null,generatedAt:catalog?.generatedAt??null,sourceStatus:catalog?.sourceStatus??null,stats:stats??null,rejectedImages:catalog?.rejectedImages??null},images:images??null,steps,issues};
}
async function load(path){try{return JSON.parse(await readFile(path,'utf8'));}catch(e){console.warn('Cannot read '+path+': '+e.message);return null;}}
async function main(){
 const dir='maintenance-report';await mkdir(dir,{recursive:true});
 const report={commit:process.env.GITHUB_SHA||null,generatedAt:new Date().toISOString(),...assess({vanilla:await load('public/classnames/vanilla.json'),catalog:await load('public/classnames/asset-candidates.json'),images:await load(join(dir,'image-sample.json')),steps:{classnames:process.env.CLASSNAMES_RESULT||'unknown',catalog:process.env.CATALOG_RESULT||'unknown',images:process.env.IMAGES_RESULT||'unknown'}})};
 await writeFile(join(dir,'asset-maintenance.json'),JSON.stringify(report,null,2)+'\n');
 const safe=s=>String(s).replace(/[\r\n]/g,' ').replace(/[<>|]/g,' ');
 const md=['## Asset catalog maintenance','', 'Status: **'+report.status.toUpperCase()+'**','', 'Commit: '+safe(report.commit),'', 'Official sources: '+report.official.verified+'/8','', 'Provider records: '+(report.catalog.stats?.providerRecords??'unavailable'),'', 'Exact official matches: '+(report.catalog.stats?.exactNames??'unavailable'),'', 'Image availability sample: '+(report.images?.successfulChecks??report.images?.successfulHeadChecks??0)+'/'+(report.images?.sampled??0),'', ...report.issues.map(i=>'- '+safe(i.severity+': '+i.code+' — '+i.detail)),'','Read-only diagnostic report. No automatic catalog replacement.',''].join('\n');
 await writeFile(join(dir,'asset-maintenance.md'),md);
 if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);
 console.log(md);if(report.status==='failed')process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
