import {readFile,writeFile,mkdir,appendFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {consolidate} from './consolidate-performance.mjs';
import {validateBudget} from './evaluate-route-budgets.mjs';
import {validateCodeBudget} from './evaluate-code-budgets.mjs';
import {validateAssetBudget} from './evaluate-asset-budgets.mjs';
export function assessGate(reports,summary,baseline,route,code,asset,commit){
 validateBudget(route,baseline);validateCodeBudget(code,baseline);validateAssetBudget(asset,baseline);
 const result=consolidate(reports,commit,baseline),issues=[];
 if(!isDeepStrictEqual(summary,result))issues.push('Consolidated report does not match recomputed assessment');
 if(result.regularChecks!==89||!['passed','warning'].includes(result.status)||result.issues.length)issues.push('Performance assessment failed or incomplete');
 const expected=new Map();
 for(const s of route.samples)expected.set('route|'+s.viewport+':'+s.route,[s.warningBytes,s.failureBytes]);
 for(const s of code.samples)for(const m of ['javascriptBytes','stylesheetBytes','javascriptCount','stylesheetCount'])expected.set('code|'+s.viewport+':'+s.route+':'+m,[s[m].warning,s[m].failure]);
 for(const m of ['javascriptBytes','stylesheetBytes'])expected.set('code|build:'+m,[code.inventory[m].warning,code.inventory[m].failure]);
 for(const t of asset.terrains)expected.set('asset|'+t.id+' WebP',[t.webp.warning,t.webp.failure]);
 for(const [label,l] of [['Combined WebP',asset.combinedWebp],['Total build',asset.build],['Combined catalog JSON',asset.catalog.combined]])expected.set('asset|'+label,[l.warning,l.failure]);
 for(const c of result.checks){
  if(c.section==='asset'&&c.label==='Catalog coverage decline')continue;
  const k=c.section+'|'+c.label,l=expected.get(k);
  if(!l||c.warning!==l[0]||c.failure!==l[1])issues.push('Budget threshold mismatch: '+k);
  expected.delete(k);
 }
 if(expected.size)issues.push('Missing configured comparisons: '+expected.size);
 return {schemaVersion:1,commit,status:issues.length?'blocked':'accepted',assessmentStatus:result.status,regularChecks:result.regularChecks,issues};
}
async function main(){
 const load=async p=>JSON.parse(await readFile(p,'utf8'));
 let r;
 try{
 const reports={route:await load('performance-report/route-budgets.json'),code:await load('performance-report/code-budgets.json'),asset:await load('performance-report/asset-budgets.json')};
 r=assessGate(reports,await load('performance-report/performance-summary.json'),await load('config/performance-baseline.json'),await load('config/performance-budgets.json'),await load('config/code-budgets.json'),await load('config/asset-budgets.json'),process.env.GITHUB_SHA);
 }catch(e){r={schemaVersion:1,commit:process.env.GITHUB_SHA,status:'blocked',issues:[String(e.message)]};}
 await mkdir('performance-report',{recursive:true});
 await writeFile('performance-report/deployment-gate.json',JSON.stringify(r,null,2)+'\n');
 const md=['## Performance deployment gate','','Status: **'+r.status+'**','Assessment: '+(r.assessmentStatus??'unverified'),'Regular checks: '+(r.regularChecks??0)+'/89','',...r.issues.map(x=>'- '+x.replace(/[\r\n<>]/g,' ')),''].join('\n');
 await writeFile('performance-report/deployment-gate.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);if(r.status!=='accepted')process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
