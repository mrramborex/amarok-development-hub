import {checkClassname,limits,buildRegistry} from './classname-registry.mjs';
export const storageKey='adh-classnames-v1';
export const emptyLibrary=()=>({version:1,imported:[],favorites:[],collections:[],recent:[]});
const names=(a,max=100000)=>{if(!Array.isArray(a)||a.length>max||a.some(n=>checkClassname(n)))throw Error('Invalid classname list.');return [...new Set(a)];};
export function validateLibrary(data){
 if(!data||data.version!==1||!Array.isArray(data.imported)||data.imported.length>limits.records||!Array.isArray(data.collections)||data.collections.length>100)throw Error('Unsupported or oversized library backup.');
 buildRegistry(data.imported);
 const imported=[],seen=new Set();for(const r of data.imported){if(!r.sourceId.startsWith('Imported: ')||r.sourceId.length>128)throw Error('Invalid imported source label.');const e={name:r.name,sourceId:r.sourceId,kind:typeof r.kind==='string'?r.kind.slice(0,80):'unknown',category:typeof r.category==='string'?r.category.slice(0,80):'Unclassified'};const k=JSON.stringify([e.sourceId,e.name,e.kind]);if(!seen.has(k)){seen.add(k);imported.push(e);}}
 const collections=[],labels=new Set();for(const c of data.collections){if(!c||typeof c.label!=='string'||!c.label.trim()||c.label.length>80||labels.has(c.label))throw Error('Invalid or repeated collection label.');labels.add(c.label);collections.push({label:c.label,names:names(c.names)});}
 return {version:1,imported,favorites:names(data.favorites),collections,recent:names(data.recent,50)};
}
export function encodeLibrary(data){const text=JSON.stringify(validateLibrary(data));if(new TextEncoder().encode(text).length>limits.bytes)throw Error('Library exceeds 5 MiB backup limit.');return text;}
export function decodeLibrary(text){if(typeof text!=='string'||new TextEncoder().encode(text).length>limits.bytes)throw Error('Backup exceeds 5 MiB.');return validateLibrary(JSON.parse(text));}
export function exportNames(list,format){const n=names(list);if(format==='txt')return n.join('\n')+'\n';if(format==='json')return JSON.stringify({classnames:n},null,2)+'\n';if(format==='xml')return '<?xml version="1.0" encoding="UTF-8"?>\n<classnames>\n'+n.map(x=>'  <classname name="'+x+'"/>').join('\n')+'\n</classnames>\n';throw Error('Unsupported export format.');}
