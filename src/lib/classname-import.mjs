import {limits,checkClassname,parseClassnameText,lookupClassname} from './classname-registry.mjs';
import {validateText,browserXML} from './validation.mjs';
export function detectFormat(text){const s=text.trimStart();return s.startsWith('<')?'xml':s.startsWith('[')||s.startsWith('{')?'json':'txt';}
export function previewImport(text,sourceId,format='auto'){
 if(typeof text!=='string'||!text.trim()||new TextEncoder().encode(text).length>limits.bytes)throw Error('Choose nonempty UTF-8 text up to 5 MiB.');
 if(typeof sourceId!=='string'||!sourceId.trim()||sourceId.length>128)throw Error('Enter a source label of 1–128 characters.');
 const selected=format==='auto'?detectFormat(text):format;
 if(selected==='txt')return {...parseClassnameText(text,sourceId),format:selected};
 if(!['xml','json'].includes(selected))throw Error('Unsupported import format.');
 const validation=validateText(text,selected,browserXML);
 if(validation.status!=='valid')throw Error(validation.diagnostics.map(d=>d.message).join('; '));
 const records=[],issues=[];
 const add=(name,location,kind='unknown')=>{
  if(records.length+issues.length>=limits.records)throw Error('Import entry limit exceeded.');
  const error=checkClassname(name);if(error){issues.push({location,name:typeof name==='string'?name:'(missing or non-string)',error});return;}
  records.push({name,sourceId,kind,category:'Unclassified'});
 };
 if(selected==='json'){
  const parsed=JSON.parse(text);
  const rows=Array.isArray(parsed)?parsed:parsed&&Array.isArray(parsed.classnames)?parsed.classnames:null;
  if(!rows)throw Error('JSON must be an array or an object with a classnames array.');
  for(const [i,row] of rows.entries())add(typeof row==='string'?row:row&&typeof row==='object'&&!Array.isArray(row)?row.name:undefined,'Entry '+(i+1));
 }else{
  const doc=new DOMParser().parseFromString(text,'application/xml'),root=doc.documentElement;
  if(root.namespaceURI)throw Error('Namespaced XML is not supported.');
  const children=n=>Array.from(n.children).filter(c=>!c.namespaceURI);
  const named=(n,tag)=>children(n).filter(c=>c.localName===tag);
  if(root.localName==='types')for(const [i,n] of named(root,'type').entries())add(n.getAttribute('name'),'Type '+(i+1),'economy');
  else if(root.localName==='classnames')for(const [i,n] of named(root,'classname').entries())add(n.getAttribute('name'),'Classname '+(i+1));
  else if(root.localName==='prototype'||root.localName==='map')for(const [i,n] of named(root,'group').entries())add(n.getAttribute('name'),'Group '+(i+1),'map-group');
  else if(root.localName==='events')for(const [i,e] of named(root,'event').entries())for(const c of named(e,'children'))for(const [j,n] of named(c,'child').entries())add(n.getAttribute('type'),'Event '+(i+1)+' child '+(j+1),'event-child');
  else if(root.localName==='spawnabletypes')for(const [i,n] of named(root,'type').entries()){
   add(n.getAttribute('name'),'Spawnable '+(i+1),'spawnable');
   for(const g of children(n).filter(c=>['attachments','cargo'].includes(c.localName)))for(const [j,item] of named(g,'item').entries())add(item.getAttribute('name'),'Spawnable '+(i+1)+' '+g.localName+' item '+(j+1),'spawnable-item');
  }else throw Error('Unsupported XML root. Supported: types, prototype, map, events, spawnabletypes, classnames.');
 }
 return {format:selected,records,issues};
}
export function diagnoseImport(preview,registry){
 const seen=new Map(),rows=[];
 for(const [index,r] of preview.records.entries()){
  const match=lookupClassname(registry,r.name),prior=seen.get(r.name)||0;
  seen.set(r.name,prior+1);
  rows.push({index,name:r.name,status:match.status,duplicate:prior>0,sources:[...new Set(match.matches.map(m=>m.sourceId))],suggestions:[...new Set(match.matches.map(m=>m.name))]});
 }
 return {rows,total:rows.length,unique:seen.size,duplicates:rows.filter(r=>r.duplicate).length,exact:rows.filter(r=>r.status==='exact').length,caseVariants:rows.filter(r=>r.status==='case-variant').length,unrecognized:rows.filter(r=>r.status==='not-in-reference').length,issues:preview.issues.length};
}
