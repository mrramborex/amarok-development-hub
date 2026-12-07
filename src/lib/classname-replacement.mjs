import {checkClassname,limits,lookupClassname} from './classname-registry.mjs';
import {detectFormat} from './classname-import.mjs';
import {validateText,browserXML} from './validation.mjs';
export function parseRules(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>limits.bytes)throw Error('Rules exceed size limit.');
 const rules=new Map();for(const [i,line] of text.split(/\r\n|\r|\n/).entries()){
  if(!line.trim()||line.trimStart().startsWith('#'))continue;
  const parts=line.split('=>').map(s=>s.trim());
  if(parts.length!==2||parts.some(checkClassname))throw Error('Rule '+(i+1)+': use OldClass => NewClass.');
  if(rules.has(parts[0]))throw Error('Repeated source rule: '+parts[0]);
  if(rules.size>=10000)throw Error('Maximum 10000 rules.');
  rules.set(parts[0],parts[1]);
 }if(!rules.size)throw Error('Enter at least one replacement rule.');return rules;
}
export function planReplacement(text,ruleText,registry,format='auto'){
 if(typeof text!=='string'||!text.trim()||new TextEncoder().encode(text).length>limits.bytes)throw Error('Load nonempty text up to 5 MiB.');
 const rules=parseRules(ruleText),selected=format==='auto'?detectFormat(text):format;
 const rows=[],counts=new Map(),destinations=new Map(),warnings=[],originalNames=new Set();
 const replace=(name,location)=>{
  if(typeof name!=='string'||checkClassname(name))return name;
  originalNames.add(name);
  if(!rules.has(name)||rules.get(name)===name)return name;
  const after=rules.get(name);if(rows.length>=limits.records)throw Error('Too many replacement occurrences.');
  rows.push({before:name,after,location});counts.set(name,(counts.get(name)||0)+1);return after;
 };
 let output=text;
 if(selected==='txt'){
  let line=0;output=text.replace(/[^\r\n]+/g,raw=>{const name=raw.trim();const next=replace(name,'Text entry '+(++line));return next===name?raw:raw.replace(name,next);});
 }else{
  if(!['xml','json'].includes(selected))throw Error('Unsupported format.');
  const result=validateText(text,selected,browserXML);if(result.status!=='valid')throw Error(result.diagnostics.map(d=>d.message).join('; '));
  if(selected==='json'){
   const data=JSON.parse(text),list=Array.isArray(data)?data:data&&Array.isArray(data.classnames)?data.classnames:null;
   if(!list)throw Error('Supported JSON: classname array or classnames array property.');
   for(let i=0;i<list.length;i++){const row=list[i];if(typeof row==='string')list[i]=replace(row,'Entry '+(i+1));else if(row&&typeof row==='object'&&!Array.isArray(row)&&typeof row.name==='string')row.name=replace(row.name,'Entry '+(i+1)+' name');}
   if(rows.length)output=JSON.stringify(data,null,2)+'\n';
  }else{
   const doc=new DOMParser().parseFromString(text,'application/xml'),root=doc.documentElement;if(root.namespaceURI)throw Error('Namespaced XML is unsupported.');
   const named=(n,tag)=>Array.from(n.children).filter(c=>!c.namespaceURI&&c.localName===tag);
   const edit=(n,attr,loc)=>{const old=n.getAttribute(attr),next=replace(old,loc);if(next!==old)n.setAttribute(attr,next);};
   if(root.localName==='types'||root.localName==='spawnabletypes'){
    for(const [i,n] of named(root,'type').entries()){edit(n,'name','Type '+(i+1));if(root.localName==='spawnabletypes')for(const tag of ['attachments','cargo'])for(const group of named(n,tag))for(const [j,item] of named(group,'item').entries())edit(item,'name','Type '+(i+1)+' '+tag+' item '+(j+1));}
   }else if(['map','prototype'].includes(root.localName)){for(const [i,n] of named(root,'group').entries())edit(n,'name','Group '+(i+1));}
   else if(root.localName==='events'){for(const [i,e] of named(root,'event').entries())for(const c of named(e,'children'))for(const [j,n] of named(c,'child').entries())edit(n,'type','Event '+(i+1)+' child '+(j+1));}
   else if(root.localName==='classnames'){for(const [i,n] of named(root,'classname').entries())edit(n,'name','Classname '+(i+1));}
   else throw Error('Unsupported XML root; no generic replacement performed.');
   if(rows.length)output=new XMLSerializer().serializeToString(doc);
  }
 }
 if(new TextEncoder().encode(output).length>limits.bytes)throw Error('Replacement output exceeds 5 MiB.');
 for(const [before,after] of rules){
  if(!counts.has(before))warnings.push(before+' has no changing occurrences.');
  if(before!==after){if(!destinations.has(after))destinations.set(after,[]);destinations.get(after).push(before);if(rules.has(after))warnings.push(before+' → '+after+' overlaps another source rule. Rules are simultaneous, never chained.');if(originalNames.has(after)&&!rules.has(after))warnings.push(after+' already exists in the source; review possible duplicate destinations.');if(registry&&lookupClassname(registry,after).status!=='exact')warnings.push(after+' has no exact loaded reference; verify independently.');}
 }
 for(const [after,sources] of destinations)if(sources.length>1)warnings.push('Multiple rules target '+after+'; review duplicate definitions.');
 return {source:text,ruleText,format:selected,output,rows,warnings,counts:[...counts]};
}
