import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,existsSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const script=fileURLToPath(new URL('./validated-build.mjs',import.meta.url));
const commit='a'.repeat(40), other='b'.repeat(40);
const root=mkdtempSync(join(tmpdir(),'adh-artifact-test-'));
let passed=0;
function run(cwd,mode,sha=commit){
  const env={...process.env,GITHUB_SHA:sha};
  delete env.GITHUB_STEP_SUMMARY;
  return spawnSync(process.execPath,[script,mode],{cwd,env,encoding:'utf8',timeout:10000});
}
function scenario(label,mutate,expected,sha=commit){
  const cwd=mkdtempSync(join(root,'case-'));
  const dist=join(cwd,'dist'), manifest=join(dist,'adh-build-manifest.json');
  mkdirSync(join(dist,'terrain/chernarusplus'),{recursive:true});
  writeFileSync(join(dist,'index.html'),'test homepage');
  writeFileSync(join(dist,'terrain/chernarusplus/official-1.23.png'),'test fixture, not a real terrain image');
  writeFileSync(join(dist,'asset.txt'),'original');
  const generated=run(cwd,'write');
  assert.equal(generated.status,0,generated.stderr);
  mutate(dist,manifest);
  const result=run(cwd,'verify',sha);
  if(expected){
    assert.equal(result.status,1,label+': expected rejection; '+result.stderr);
    assert.match(result.stderr,expected,label);
    if(label!=='Missing manifest')assert.ok(existsSync(manifest),label+': rejected manifest must remain');
  }else{
    assert.equal(result.status,0,result.stderr);
    assert.ok(!existsSync(manifest),'Successful verification must remove manifest');
  }
  console.log('PASS: '+label);passed++;
}
const changeManifest=(path,fn)=>{const m=JSON.parse(readFileSync(path,'utf8'));fn(m);writeFileSync(path,JSON.stringify(m));};
try{
  scenario('Valid artifact',()=>{},null);
  scenario('Wrong commit',()=>{},/Artifact commit mismatch/,other);
  scenario('Wrong base',(_,m)=>changeManifest(m,x=>x.base='/wrong/'),/Artifact base mismatch/);
  scenario('Modified same-size file',d=>writeFileSync(join(d,'asset.txt'),'modified'),/Artifact inventory or SHA-256 mismatch/);
  scenario('Missing file',d=>rmSync(join(d,'asset.txt')),/Artifact inventory or SHA-256 mismatch/);
  scenario('Unexpected file',d=>writeFileSync(join(d,'extra.txt'),'extra'),/Artifact inventory or SHA-256 mismatch/);
  scenario('Missing terrain image',d=>rmSync(join(d,'terrain/chernarusplus/official-1.23.png')),/official-1.23.png/);
  scenario('Missing manifest',(_,m)=>rmSync(m),/ENOENT/);
  scenario('Malformed manifest',(_,m)=>writeFileSync(m,'not json'),/SyntaxError/);
  scenario('Wrong schema',(_,m)=>changeManifest(m,x=>x.schemaVersion=99),/99 !== 1/);
  scenario('Symbolic link',d=>{rmSync(join(d,'asset.txt'));symlinkSync('index.html',join(d,'asset.txt'));},/Unexpected non-regular build entry/);
  console.log('Artifact integrity tests: '+passed+'/11 PASS');
}finally{rmSync(root,{recursive:true,force:true});}
