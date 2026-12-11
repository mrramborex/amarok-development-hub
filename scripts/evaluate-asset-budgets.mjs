import {readFile,stat,mkdir,writeFile,appendFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const ids=['chernarusplus','enoch','sakhal','nasdara'];
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const limit=(n,w,f)=>({baseline:n,warning:Math.floor(n*(100+w)/100),failure:Math.floor(n*(100+f)/100)});
const same=(a,b)=>a&&Object.keys(b).every(k=>a[k]===b[k]);
export function validateAssetBudget(c,b){
 if(c?.schemaVersion!==1||c.mode!=='evaluation-only'||c.baselineId!==b?.id||c.baselineCommit!==b.source?.commit||c.terrainSourceCommit!==b.terrainReference?.sourceCommit)throw Error('Asset budget provenance mismatch');
 if(!Array.isArray(c.terrains)||c.terrains.length!==4||new Set(c.terrains.map(t=>t.id)).size!==4)throw Error('Invalid terrain budget inventory');
 for(const id of ids){const t=c.terrains.find(t=>t.id===id),r=b.terrainReference.terrains.find(t=>t.id===id);if(!t||!r||t.pngBytes!==r.pngBytes||!same(t.webp,limit(r.webpBytes,3,5)))throw Error('Invalid terrain budget: '+id);}
 if(!same(c.combinedWebp,limit(b.terrainReference.terrains.reduce((n,t)=>n+t.webpBytes,0),3,5))||!same(c.build,limit(b.inventory.totalBytes,5,10))||!same(c.catalog?.combined,limit(c.catalog.measurement.vanillaBytes+c.catalog.measurement.catalogBytes,5,10)))throw Error('Invalid aggregate budget');
 if(!same(c.catalog.measurement,{commit:'033985d0818ce78c0786cbfa65691c74286e90c2',runId:48820770764,jobId:150109340956,vanillaBytes:1215265,catalogBytes:5313810}))throw Error('Catalog measurement provenance mismatch');
 if(!/^[a-f0-9]{40}$/.test(c.catalog.officialRevision)||c.catalog.officialSources!==8||['officialRecords','officialNames','providerRecords','exactNames','uniqueImageMatches'].some(k=>!integer(c.catalog[k])||!c.catalog[k]))throw Error('Invalid catalog reference');
}
export function evaluateAssets(data,c,b,commit){
 validateAssetBudget(c,b);
 const checks=[],issues=[];
 const fail=s=>issues.push(s);
 const compare=(name,n,l)=>checks.push({name,actual:integer(n)?n:null,...l,status:!integer(n)||n>l.failure?'failed':n>l.warning?'warning':'passed'});
 if(!/^[a-f0-9]{40}$/.test(commit||'')||data.commit!==commit)fail('Audit commit mismatch');
 if(!Array.isArray(data.terrains)||data.terrains.length!==4||new Set(data.terrains.map(t=>t.id)).size!==4)fail('Missing or duplicate terrain resources');
 let total=0;
 for(const t of c.terrains){
 const a=data.terrains?.find(x=>x.id===t.id);
 if(!a||a.status!=='verified'||a.pngBytes!==t.pngBytes||!integer(a.webpBytes)||a.webpBytes===0||a.webpBytes>=a.pngBytes||!a.integrity)fail('Terrain integrity or fallback mismatch: '+t.id);
 compare(t.id+' WebP',a?.webpBytes,t.webp);total+=a?.webpBytes??0;
 }
 compare('Combined WebP',total,c.combinedWebp);
 compare('Total build',data.buildBytes,c.build);
 const v=data.vanilla,p=data.catalog;
 if(!v||v.revision!==c.catalog.officialRevision||v.sources!==c.catalog.officialSources||v.records!==c.catalog.officialRecords||v.names!==c.catalog.officialNames)fail('Official classname reference mismatch');
 if(!p||p.unavailable||p.sources!==8||p.officialNames!==v?.names||p.records!==p.providerRecords||!integer(p.exactNames)||!integer(p.uniqueImageMatches)||p.exactNames>p.officialNames||p.uniqueImageMatches>p.exactNames)fail('Asset catalog unavailable or inconsistent');
 else if(p.records<c.catalog.providerRecords||p.exactNames<c.catalog.exactNames||p.uniqueImageMatches<c.catalog.uniqueImageMatches)checks.push({name:'Catalog coverage decline',status:'warning',actual:p.records,baseline:c.catalog.providerRecords});
 if(!integer(v?.bytes)||!integer(p?.bytes)||v.bytes===0||p.bytes===0)fail('Missing catalog size measurements');
 compare('Combined catalog JSON',v?.bytes+p?.bytes,c.catalog.combined);
 return {schemaVersion:1,budgetId:c.id,commit,mode:c.mode,status:issues.length||checks.some(x=>x.status==='failed')?'failed':checks.some(x=>x.status==='warning')?'warning':'passed',checks,issues,metrics:{vanilla:v??null,catalog:p??null,terrains:data.terrains??[]}};
}
async function collect(audit,commit){
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const read=async p=>readFile('dist/'+p);
 const json=async p=>JSON.parse(await read(p));
 const opt=await json('terrain/optimization-report.json');
 const acq=await json('terrain/acquisition-report.json');
 const terrains=[];
 for(const id of ids){
 const file=id==='chernarusplus'?'official-1.23.png':'official-ce.png';
 const e=opt.terrains.find(x=>x.id===id);
 const png=await read('terrain/'+id+'/'+file),webp=await read('terrain/'+id+'/'+file.replace('.png','.webp'));
 const a=acq.find(x=>x.id===id);
 const integrity=opt.version===1&&opt.terrains.length===4&&new Set(opt.terrains.map(x=>x.id)).size===4&&e?.source===file&&e?.file===file.replace('.png','.webp')&&e.sourceBytes===png.length&&e.bytes===webp.length&&e.sourceSha256===hash(png)&&e.sha256===hash(webp)&&/^[a-f0-9]{64}$/.test(e.pixelSha256||'')&&(id==='chernarusplus'?createHash('sha1').update('blob '+png.length+'\0').update(png).digest('hex')==='2baabefadd19f3604dd4a02ee219e12df913222d':a?.status==='verified'&&a.sha256===hash(png));
 terrains.push({id,status:e?.status,pngBytes:png.length,webpBytes:webp.length,integrity});
 }
 const vb=await read('classnames/vanilla.json'),pb=await read('classnames/asset-candidates.json'),v=JSON.parse(vb),p=JSON.parse(pb);
 const sourceIds=['chernarusplus','enoch','sakhal','nasdara'].flatMap(t=>['types.xml','mapgroupproto.xml'].map(f=>t+':'+f));
 const sources=sourceIds.filter(id=>v.report.filter(s=>s.sourceId===id&&s.status==='verified'&&s.count===v.records.filter(r=>r.sourceId===id).length&&s.count>0).length===1).length;
 return {commit:audit.commit,buildBytes:audit.inventory?.totalBytes,terrains,vanilla:{revision:v.revision,sources:v.report.length===8?sources:0,records:v.records.length,names:new Set(v.records.map(r=>r.name)).size,bytes:vb.length},catalog:{unavailable:p.sourceStatus==='unavailable',sources:p.officialSourcesVerified,records:p.records.length,providerRecords:p.stats?.providerRecords,officialNames:p.stats?.officialNames,exactNames:p.stats?.exactNames,uniqueImageMatches:p.stats?.uniqueImageMatches,bytes:pb.length}};
}
async function main(){
 const load=async p=>JSON.parse(await readFile(p,'utf8'));
 const c=await load('config/asset-budgets.json'),b=await load('config/performance-baseline.json');
 validateAssetBudget(c,b);
 if(process.argv.includes('--validate')){console.log('Asset budget configuration: four terrains and three aggregate limits verified');return;}
 const commit=process.env.GITHUB_SHA;
 let r;try{const audit=await load('performance-report/baseline.json');if(audit.schemaVersion!==2)throw Error('Invalid audit schema');r=evaluateAssets(await collect(audit,commit),c,b,commit);}catch(e){r={schemaVersion:1,budgetId:c.id,commit,mode:c.mode,status:'failed',checks:[],issues:[String(e.message)],metrics:{}};}
 await mkdir('performance-report',{recursive:true});
 await writeFile('performance-report/asset-budgets.json',JSON.stringify(r,null,2)+'\n');
 const md=['## Terrain and asset budgets','','Status: **'+r.status+'** (evaluation only)','','| Resource | Actual bytes | Warning limit | Failure limit | Status |','|---|---:|---:|---:|---|',...r.checks.map(x=>'| '+x.name+' | '+(x.actual??'?')+' | '+(x.warning??'—')+' | '+(x.failure??'—')+' | '+x.status+' |'),'','Official classname JSON bytes: '+(r.metrics.vanilla?.bytes??'unverified'),'Visual asset catalog JSON bytes: '+(r.metrics.catalog?.bytes??'unverified'),'',...r.issues.map(x=>'- '+String(x).replace(/[\r\n<>]/g,' ')),'','No asset modifications. Deployment enforcement is not active.',''].join('\n');
 await writeFile('performance-report/asset-budgets.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
