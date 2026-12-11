import {readFile} from 'node:fs/promises';
import {approvedPreview} from '../src/lib/asset-viewer.mjs';
import {rotatingSample,probe,pool} from './resource-probe.mjs';
const data=JSON.parse(await readFile(new URL('../public/classnames/asset-candidates.json',import.meta.url),'utf8'));
if(data.sourceStatus==='unavailable')throw Error('Provider unavailable: '+data.reason);
const names=new Map();for(const r of data.records){if(r.kind==='config')names.set(r.name,(names.get(r.name)||0)+1);}
const urls=[...new Set(data.records.map(approvedPreview).filter(Boolean))].sort();
const sampled=rotatingSample(urls);
const results=await pool(sampled,async url=>({url,...await probe(url,{image:true})}));
const available=results.filter(r=>r.state==='available'),issues=results.filter(r=>r.state!=='available');
console.log(JSON.stringify({records:data.records.length,duplicateConfigNames:[...names].filter(([,n])=>n>1).length,uniqueImageUrls:urls.length,sampled:sampled.length,successfulHeadChecks:available.filter(r=>r.method==='HEAD').length,successfulChecks:available.length,successfulGetChecks:available.filter(r=>r.method==='GET').length,issues,results},null,2));
if(!sampled.length||!available.length)process.exitCode=1;
