import {checkClassname} from './classname-registry.mjs';
export function buildAssetIndex(records){
 if(!Array.isArray(records)||records.length>100000)throw Error('Invalid asset catalog.');
 const byId=new Map(),exact=new Map(),folded=new Map(),search=[];
 for(const r of records){
  if(!r||typeof r.id!=='string'||byId.has(r.id)||typeof r.name!=='string')throw Error('Invalid or duplicate asset identity.');
  byId.set(r.id,r);
  if(r.kind==='config'&&!checkClassname(r.name)){
   if(!exact.has(r.name))exact.set(r.name,[]);exact.get(r.name).push(r);
   const k=r.name.toLowerCase();if(!folded.has(k))folded.set(k,new Set());folded.get(k).add(r.name);
  }
  search.push({record:r,text:[r.name,r.label,r.category,r.tags].filter(x=>typeof x==='string').join(' ').toLowerCase()});
 }
 return {byId,exact,folded,search};
}
export function matchAsset(index,name){
 if(checkClassname(name))return {status:'invalid-format',candidates:[],asset:null};
 const exact=index.exact.get(name)||[];
 if(exact.length>1)return {status:'ambiguous',candidates:exact,asset:null};
 if(exact.length===1)return {status:exact[0].imageCandidate?'image-candidate':'missing-image',candidates:exact,asset:exact[0]};
 const variants=index.folded.get(name.toLowerCase());
 return {status:variants?'case-variant':'not-found',candidates:variants?[...variants].flatMap(n=>index.exact.get(n)):[],asset:null};
}
export function searchAssets(index,{query='',category='',kind='config',availability='all',offset=0,limit=50}={}){
 if(typeof query!=='string'||query.length>500||!Number.isInteger(offset)||offset<0||!Number.isInteger(limit)||limit<1||limit>200||!['all','candidate','missing'].includes(availability))throw Error('Invalid asset search options.');
 const tokens=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const hits=index.search.filter(({record:r,text})=>(!kind||r.kind===kind)&&(!category||r.category===category)&&(availability==='all'||(availability==='candidate'?!!r.imageCandidate:!r.imageCandidate))&&tokens.every(t=>text.includes(t)));
 return {total:hits.length,records:hits.slice(offset,offset+limit).map(x=>x.record)};
}
