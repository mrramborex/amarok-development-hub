import assert from 'node:assert/strict';
import {readdir,readFile,writeFile,unlink,appendFile} from 'node:fs/promises';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

const mode=process.argv[2], root='dist', manifestName='adh-build-manifest.json';
const sha=process.env.GITHUB_SHA;
assert.match(sha||'',/^[a-f0-9]{40}$/,'Expected full commit SHA');
async function report(message){
  console.log(message);
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,message+'\n\n');
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
async function inventory(dir=root){
  const files=[];
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const path=join(dir,entry.name);
    if(entry.isDirectory())files.push(...await inventory(path));
    else {
      assert.ok(entry.isFile(),'Unexpected non-regular build entry: '+path);
      const name=relative(root,path).replaceAll('\\','/');
      if(name===manifestName)continue;
      const bytes=await readFile(path);
      files.push({path:name,bytes:bytes.length,sha256:hash(bytes)});
    }
  }
  return files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
if(mode==='write'){
  const files=await inventory();
  assert.ok(files.some(f=>f.path==='index.html'&&f.bytes>0));
  assert.ok(files.some(f=>f.path==='terrain/chernarusplus/official-1.23.png'&&f.bytes>0));
  await writeFile(join(root,manifestName),JSON.stringify({schemaVersion:1,commit:sha,base:'/amarok-development-hub/',files},null,2)+'\n');
  await report('Validated artifact manifest: '+files.length+' files; commit '+sha);
}else if(mode==='verify'){
  const m=JSON.parse(await readFile(join(root,manifestName),'utf8'));
  assert.equal(m.schemaVersion,1);assert.equal(m.commit,sha,'Artifact commit mismatch');
  assert.equal(m.base,'/amarok-development-hub/','Artifact base mismatch');
  const actual=await inventory();
  assert.ok(actual.some(f=>f.path==='index.html'&&f.bytes>0));
  assert.ok(actual.some(f=>f.path==='terrain/chernarusplus/official-1.23.png'&&f.bytes>0));
  assert.deepEqual(actual,m.files,'Artifact inventory or SHA-256 mismatch');
  await unlink(join(root,manifestName));
  await report('Verified '+actual.length+' artifact files for exact commit '+sha);
}else if(mode==='resolve'){
  assert.ok(process.env.GITHUB_TOKEN,'Missing read-only workflow token');
  assert.equal(process.env.GITHUB_REF,'refs/heads/develop');
  const api=process.env.GITHUB_API_URL||'https://api.github.com';
  const repo=process.env.GITHUB_REPOSITORY;
  assert.match(repo||'',/^[\w.-]+\/[\w.-]+$/);
  const url=api+'/repos/'+repo+'/actions/workflows/validate.yml/runs?event=push&branch=develop&head_sha='+sha+'&per_page=30';
  for(let i=0;i<48;i++){
    const res=await fetch(url,{headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(10000)});
    assert.ok(res.ok,'Validation workflow lookup HTTP '+res.status);
    const data=await res.json();
    const runs=data.workflow_runs.filter(r=>r.head_sha===sha&&r.head_branch==='develop'&&r.event==='push'&&r.head_repository?.full_name===repo).sort((a,b)=>b.id-a.id);
    const run=runs[0];
    if(run?.status==='completed'){
      assert.equal(run.conclusion,'success','Exact-commit validation did not succeed');
      assert.ok(Number.isSafeInteger(run.id));
      await appendFile(process.env.GITHUB_OUTPUT,'run_id='+run.id+'\n');
      await report('Successful exact-commit validation run '+run.id);
      break;
    }
    if(i===47)throw Error('Timed out awaiting exact-commit validation');
    await delay(10000);
  }
}else throw Error('Expected write, verify or resolve');
