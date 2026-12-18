import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {summarize,markdown,suites} from './summarize-release-acceptance.mjs';
const dir=await mkdtemp(join(tmpdir(),'adh-summary-'));
const commit='test-commit';
const make=(s,failed=false)=>({schemaVersion:1,commit,status:failed?'failed':'passed',results:['chromium','firefox','webkit'].flatMap(browser=>Array.from({length:s.expected/3},(_,i)=>({browser,label:'Scenario '+i,status:failed&&i===0?'failed':'passed',...(failed&&i===0?{reason:'Identical failure\n detail'}:{})})))});
const put=(s,r)=>writeFile(join(dir,s.file),JSON.stringify(r));
try{
 let r=await summarize(dir,commit);assert.equal(r.status,'attention');assert.ok(r.suites.every(s=>s.status==='not-run'));
 for(const s of suites)await put(s,make(s));r=await summarize(dir,commit);assert.equal(r.status,'passed');assert.match(markdown(r),/45\/45/);
 await put(suites[1],make(suites[1],true));r=await summarize(dir,commit);assert.equal(r.suites[1].passed,21);assert.equal(r.suites[1].issues.length,1);assert.equal(r.suites[1].issues[0].browsers.length,3);
 const incomplete=make(suites[1]);incomplete.results.pop();await put(suites[1],incomplete);assert.equal((await summarize(dir,commit)).suites[1].status,'incomplete');
 const duplicate=make(suites[1]);duplicate.results[1]=duplicate.results[0];await put(suites[1],duplicate);assert.equal((await summarize(dir,commit)).suites[1].status,'invalid');
 const stale=make(suites[1]);stale.commit='old';await put(suites[1],stale);assert.equal((await summarize(dir,commit)).suites[1].status,'invalid');
 await writeFile(join(dir,suites[1].file),'{invalid');assert.equal((await summarize(dir,commit)).suites[1].status,'invalid');
 const inconsistent=make(suites[1]);inconsistent.status='failed';await put(suites[1],inconsistent);assert.equal((await summarize(dir,commit)).suites[1].status,'invalid');
 console.log('Compact acceptance summary: 8/8 scenarios PASS');
}finally{await rm(dir,{recursive:true,force:true});}
