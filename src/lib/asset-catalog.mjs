import {checkClassname} from './classname-registry.mjs';
export const provider='https://samsobjectfinder.com';
export function normalizeAssets(meta,rows){
 if(meta?.apiVersion!=='v1'||meta.schemaVersion!==1||!Array.isArray(rows)||rows.length!==meta.objectCount||rows.length>100000)throw Error('Provider schema/count mismatch');
 const ids=new Set(),records=[];let rejectedImages=0;
 for(const row of rows){
  if(!row||typeof row.id!=='string'||!/^dzobj_[a-z0-9]+$/.test(row.id)||ids.has(row.id)||typeof row.objectName!=='string'||!row.objectName.trim())throw Error('Invalid or duplicate provider identity');
  ids.add(row.id);
  let image=null;
  if(row.imageUrl){try{const u=new URL(row.imageUrl);if(u.origin!==provider||u.username||u.password||u.search||u.hash||!u.pathname.startsWith('/images/')||!/\.(jpg|jpeg|png|webp)$/i.test(u.pathname))throw Error('Unapproved image path');image=u.href;}catch{rejectedImages++;}}
  records.push({id:row.id,name:row.objectName,kind:row.modelType==='Config'&&!checkClassname(row.objectName)?'config':row.modelType==='Raw P3D'?'raw-model':'other',label:typeof row.inGameName==='string'?row.inGameName.slice(0,200):'',category:typeof row.category==='string'?row.category.slice(0,100):'',tags:typeof row.searchTags==='string'?row.searchTags.slice(0,1000):'',imageCandidate:image,provenance:'provider-reuse-statement; contributor clearance pending'});
 }
 return {records,rejectedImages};
}
export function coverage(records,official){
 const names=new Set(official.map(r=>r.name)),matches=new Map();
 for(const r of records){if(r.kind!=='config')continue;if(!matches.has(r.name))matches.set(r.name,[]);matches.get(r.name).push(r);}
 return {providerRecords:records.length,configRecords:records.filter(r=>r.kind==='config').length,rawModels:records.filter(r=>r.kind==='raw-model').length,imageCandidates:records.filter(r=>r.imageCandidate).length,officialNames:names.size,exactNames:[...names].filter(n=>matches.has(n)).length,uniqueImageMatches:[...names].filter(n=>matches.get(n)?.length===1&&matches.get(n)[0].imageCandidate).length,ambiguousNames:[...names].filter(n=>(matches.get(n)?.length||0)>1).length,additionalConfigCandidates:[...matches.keys()].filter(n=>!names.has(n)).length};
}
