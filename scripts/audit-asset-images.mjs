import {readFile} from 'node:fs/promises';
import {approvedPreview} from '../src/lib/asset-viewer.mjs';
const data=JSON.parse(await readFile(new URL('../public/classnames/asset-candidates.json',import.meta.url),'utf8'));
if(data.sourceStatus==='unavailable')throw Error('Provider unavailable: '+data.reason);
const names=new Map();for(const r of data.records){if(r.kind==='config')names.set(r.name,(names.get(r.name)||0)+1);}
const urls=[...new Set(data.records.map(approvedPreview).filter(Boolean))].sort();
const sampled=urls.filter((_,i)=>i%Math.max(1,Math.floor(urls.length/24))===0).slice(0,24);
let good=0;const issues=[];
for(const url of sampled){try{const res=await fetch(url,{method:'HEAD',redirect:'error',signal:AbortSignal.timeout(15000)});if(res.ok&&/^image\//i.test(res.headers.get('content-type')||''))good++;else issues.push({url,status:res.status,type:res.headers.get('content-type')});}catch(e){issues.push({url,error:String(e.message)});}}
console.log(JSON.stringify({records:data.records.length,duplicateConfigNames:[...names].filter(([,n])=>n>1).length,uniqueImageUrls:urls.length,sampled:sampled.length,successfulHeadChecks:good,issues},null,2));
if(sampled.length&&!good)process.exitCode=1;
