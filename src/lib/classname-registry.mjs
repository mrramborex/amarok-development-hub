// Case-preserving, provenance-aware classname registry. No network or persistence.
export const limits=Object.freeze({records:100000,bytes:5*1024*1024});
export function checkClassname(name){
 if(typeof name!=='string'||!name.length||name.length>255)return 'Enter a classname of 1–255 characters.';
 if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name))return 'Expected an identifier containing letters, digits and underscores.';
 return '';
}
export function buildRegistry(records){
 if(!Array.isArray(records)||records.length>limits.records)throw Error('Registry record limit exceeded.');
 const exact=new Map(),folded=new Map();
 for(const record of records){
  if(!record||checkClassname(record.name)||typeof record.sourceId!=='string'||!record.sourceId.trim())throw Error('Invalid classname or missing source provenance.');
  const entry=Object.freeze({name:record.name,sourceId:record.sourceId,category:typeof record.category==='string'?record.category:'Unclassified',kind:typeof record.kind==='string'?record.kind:'unknown'});
  if(!exact.has(entry.name))exact.set(entry.name,[]);
  exact.get(entry.name).push(entry);
  const key=entry.name.toLowerCase();if(!folded.has(key))folded.set(key,new Set());folded.get(key).add(entry.name);
 }
 return {exact,folded};
}
export function lookupClassname(registry,name){
 const error=checkClassname(name);if(error)return {status:'invalid-format',error,matches:[]};
 const direct=registry.exact.get(name);if(direct)return {status:'exact',matches:[...direct]};
 const variants=registry.folded.get(name.toLowerCase());if(variants)return {status:'case-variant',matches:[...variants].flatMap(n=>registry.exact.get(n))};
 return {status:'not-in-reference',matches:[]};
}
export function registryDiagnostics(registry){
 const duplicates=[],sourceOverlaps=[],caseVariants=[];
 for(const [name,entries] of registry.exact){const counts=new Map();for(const e of entries)counts.set(e.sourceId,(counts.get(e.sourceId)||0)+1);for(const [sourceId,count] of counts)if(count>1)duplicates.push({name,sourceId,count});if(counts.size>1)sourceOverlaps.push({name,sources:[...counts.keys()]});}
 for(const names of registry.folded.values())if(names.size>1)caseVariants.push([...names]);
 return {duplicates,sourceOverlaps,caseVariants};
}
export function parseClassnameText(text,sourceId){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>limits.bytes)throw Error('Expected UTF-8 text up to 5 MiB.');
 if(typeof sourceId!=='string'||!sourceId.trim())throw Error('Source name required.');
 const records=[],issues=[];
 for(const [i,line] of text.split(/\r\n|\r|\n/).entries()){
  const name=line.trim();if(!name||name.startsWith('#')||name.startsWith('//'))continue;
  const error=checkClassname(name);if(error){issues.push({line:i+1,name,error});continue;}
  if(records.length>=limits.records)throw Error('Registry record limit exceeded.');
  records.push({name,sourceId,kind:'unknown',category:'Unclassified'});
 }
 return {records,issues};
}
