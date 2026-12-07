import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {normalizeAssets,coverage,provider} from '../src/lib/asset-catalog.mjs';
const out=new URL('../public/classnames/',import.meta.url);
async function json(path,max){const response=await fetch(provider+path,{signal:AbortSignal.timeout(90000),redirect:'error'});if(!response.ok)throw Error('HTTP '+response.status);const reader=response.body.getReader();let size=0;const chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max)throw Error('Response exceeds limit');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
await mkdir(out,{recursive:true});
try{
 const meta=await json('/api/v1/meta.json',65536),rows=await json('/api/v1/objects.full.json',32*1024*1024);
 const normalized=normalizeAssets(meta,rows);
 const vanilla=JSON.parse(await readFile(new URL('vanilla.json',out),'utf8'));
 const stats=coverage(normalized.records,vanilla.records);
 const result={version:1,provider,generatedAt:meta.generatedAt,sourceStatus:'image display approved by project owner; provider attribution required',officialSourcesVerified:vanilla.report.filter(r=>r.status==='verified').length,stats,rejectedImages:normalized.rejectedImages,records:normalized.records};
 const file=new URL('asset-candidates.json',out),temp=new URL('asset-candidates.tmp',out);
 await writeFile(temp,JSON.stringify(result));await rename(temp,file);
 console.log('Asset catalog audit: '+JSON.stringify({...stats,rejectedImages:normalized.rejectedImages,officialSourcesVerified:result.officialSourcesVerified}));
}catch(e){console.warn('Asset catalog unavailable: '+e.message);await writeFile(new URL('asset-candidates.json',out),JSON.stringify({version:1,provider,sourceStatus:'unavailable',reason:String(e.message),records:[]}));}
