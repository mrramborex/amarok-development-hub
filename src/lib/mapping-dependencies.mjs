import {buildRegistry,lookupClassname} from './classname-registry.mjs';
export function inspectDependencies(records,sources){
 const all=[],origin=new Map();for(const [kind,entries] of Object.entries(sources)){for(const r of entries){all.push(r);const key=JSON.stringify([r.name,r.sourceId]);if(!origin.has(key))origin.set(key,new Set());origin.get(key).add(kind);}}
 const registry=buildRegistry(all),counts=new Map();for(const r of records){if(!counts.has(r.name))counts.set(r.name,{name:r.name,count:0,indices:[]});const row=counts.get(r.name);row.count++;row.indices.push(r.index);}
 const rows=[...counts.values()].map(row=>{if(/\.p3d$/i.test(row.name))return {...row,status:'raw-model',sources:[],kinds:[]};const found=lookupClassname(registry,row.name);const kinds=[...new Set(found.matches.flatMap(r=>[...(origin.get(JSON.stringify([r.name,r.sourceId]))||[])]))];return {...row,status:found.status==='exact'?'exact':found.status==='not-in-reference'?'unresolved':found.status,sources:[...new Set(found.matches.map(r=>r.sourceId))],kinds,variants:[...new Set(found.matches.map(r=>r.name))]};}).sort((a,b)=>a.name.localeCompare(b.name));
 const summary={exact:0,'case-variant':0,unresolved:0,'raw-model':0,'invalid-format':0};for(const row of rows)summary[row.status]++;
 return {placements:records.length,unique:rows.length,summary,rows};
}
