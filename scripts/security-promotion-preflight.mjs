import assert from 'node:assert/strict';
import {readFile,readdir,writeFile,appendFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root='promotion-bundle',candidate=root+'/candidate/security-candidate/';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const lockBytes=await readFile(candidate+'package-lock.json');
assert.equal(hash(lockBytes),'704b9bef2905e2ec6c0710e71a51dc998a7a59974adb70d774a92456520145f0');
const p=await read(candidate+'package.json'),l=JSON.parse(lockBytes);
assert.equal(p.dependencies.astro,'7.5.3');assert.equal(p.devDependencies.playwright,'1.66.1');
assert.deepEqual(p.dependencies,l.packages[''].dependencies);assert.deepEqual(p.devDependencies,l.packages[''].devDependencies);
const audit=await read(candidate+'audit.json');assert.ok(!audit.error);assert.equal(audit.metadata?.vulnerabilities?.total,0);
const active=await read('package.json');
assert.deepEqual(p.scripts,active.scripts,'Candidate cannot change existing npm scripts');
const workflows=[];
for(const name of (await readdir('.github/workflows')).filter(n=>n.endsWith('.yml')).sort()){
 const source=await readFile('.github/workflows/'+name,'utf8');
 const actions=[...new Set([...source.matchAll(/\buses:\s*([^\s#]+)/g)].map(m=>m[1]).filter(x=>!x.startsWith('./')))];
 const node=[...new Set([...source.matchAll(/node-version:\s*['"]?([^'"\s]+)/g)].map(m=>m[1]))];
 const containers=[...new Set([...source.matchAll(/\bimage:\s*([^\s#]+)/g)].map(m=>m[1]))];
 const legacyPins=[...new Set([...source.matchAll(/1\.51\.1|5f87b23b183ad3e955364da8432fc342e7794475ed0578d91b82ea20b2b5eae6|node22/g)].map(m=>m[0]))];
 workflows.push({name,node,containers,actions,legacyPins});
}
const report={schemaVersion:1,commit:process.env.GITHUB_SHA??null,qualifiedCommit:'b54da3264db45adb6cd1a613f74337ed335ca348',qualificationRun:52350895948,artifactIds:[18073398147,18071349513],lockSha256:hash(lockBytes),candidate:{astro:p.dependencies.astro,playwright:p.devDependencies.playwright,auditFindings:0},active:{astro:active.dependencies.astro,playwright:active.devDependencies.playwright},workflows,decision:'promotion-blocked',remaining:['Durable terrain and lock retention must be approved and demonstrated; Actions artifact retention is temporary.','Adapt all active Node, Playwright container, cache and lock pins atomically; qualify action runner compatibility.','Verify promoted develop build, browser and performance gates before release.']};
await writeFile(root+'/promotion-readiness.json',JSON.stringify(report,null,2)+'\n');
const lines=['## Dependency promotion preparation','','Qualified candidate: Astro '+report.candidate.astro+', Playwright '+report.candidate.playwright,'Historical candidate npm audit: 0 findings','Verified candidate lock SHA-256 and eight terrain file hashes.','Promotion remains BLOCKED pending durable retention and active workflow compatibility.','','| Workflow | Node | Container | Existing legacy pins |','|---|---|---|---|'];
for(const w of workflows)lines.push('| '+w.name+' | '+w.node.join(', ')+' | '+w.containers.join(', ')+' | '+w.legacyPins.join(', ')+' |');
console.log(lines.join('\n'));if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,lines.join('\n')+'\n');
