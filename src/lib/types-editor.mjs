import {validateText,browserXML} from './validation.mjs';
export const fields=[
 {id:'nominal',label:'Nominal',help:'Desired economy count. Raising this may increase availability, but it does not guarantee that many items on the ground.',min:0},
 {id:'min',label:'Minimum',help:'Lower count used in replenishment decisions. Usually no greater than nominal.',min:0},
 {id:'lifetime',label:'Lifetime (seconds)',help:'Item lifetime in seconds. Cleanup also depends on persistence and player interaction.',min:0},
 {id:'restock',label:'Restock (seconds)',help:'Restock timing in seconds. Zero is a valid value.',min:0},
 {id:'quantmin',label:'Minimum quantity (%)',help:'Minimum percentage of applicable item quantity or fill. -1 leaves quantity unspecified.',min:-1,max:100},
 {id:'quantmax',label:'Maximum quantity (%)',help:'Maximum percentage of applicable item quantity or fill. -1 leaves quantity unspecified.',min:-1,max:100}
];
export function checkNumber(id,value){
 const f=fields.find(f=>f.id===id);if(!f)return 'Unsupported field.';
 if(!/^-?\d+$/.test(value)||!Number.isSafeInteger(Number(value)))return 'Enter a whole number.';
 const n=Number(value);if(n<f.min||n>(f.max??2147483647))return 'Allowed range: '+f.min+' to '+(f.max??2147483647)+'.';
 return '';
}
export function entriesOf(doc){return Array.from(doc.documentElement.children).filter(n=>n.localName==='type'&&!n.namespaceURI);}
export function fieldNode(entry,id){
 const nodes=Array.from(entry.children).filter(n=>n.localName===id&&!n.namespaceURI);
 return nodes.length===1&&Array.from(nodes[0].childNodes).every(n=>n.nodeType===3)?nodes[0]:null;
}
export function openTypes(text){
 const report=validateText(text,'xml',browserXML);
 if(report.status!=='valid')throw Error(report.diagnostics.map(d=>d.message).join('; '));
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.documentElement.localName!=='types'||doc.documentElement.namespaceURI)throw Error('Expected the unnamespaced types root. Choose a types.xml file.');
 return doc;
}
export function applyValues(entry,values){
 const pending=[];
 for(const [id,value] of Object.entries(values)){
  const node=fieldNode(entry,id);if(!node)throw Error('Missing or complex field '+id+' cannot be edited in this version.');
  if(node.textContent.trim()===value)continue;
  const error=checkNumber(id,value);if(error)throw Error(id+': '+error);
  pending.push([node,value]);
 }
 for(const [node,value] of pending)node.textContent=value;
 return pending.length;
}
export function reviewEntry(entry){
 const warnings=[];
 const value=id=>{const n=fieldNode(entry,id);return n&&/^-?\d+$/.test(n.textContent.trim())?Number(n.textContent.trim()):null;};
 for(const f of fields){const n=fieldNode(entry,f.id);if(n){const err=checkNumber(f.id,n.textContent.trim());if(err)warnings.push(f.label+': '+err);}}
 const nom=value('nominal'),min=value('min'),qmin=value('quantmin'),qmax=value('quantmax');
 if(nom!==null&&min!==null&&min>nom)warnings.push('Minimum exceeds nominal. Review replenishment settings.');
 if(qmin!==null&&qmax!==null&&qmin>=0&&qmax>=0&&qmin>qmax)warnings.push('Minimum quantity exceeds maximum quantity.');
 if(qmin!==null&&qmax!==null&&(qmin===-1)!==(qmax===-1))warnings.push('Only one quantity boundary is -1. Verify the intended behavior.');
 return warnings;
}
export function serializeTypes(doc){return new XMLSerializer().serializeToString(doc);}

export const flagFields=[
 {id:'count_in_cargo',label:'Count in cargo',help:'Include items inside cargo inventories in the economy count.'},
 {id:'count_in_hoarder',label:'Count in storage',help:'Include items in hoarder storage in the economy count.'},
 {id:'count_in_map',label:'Count on map',help:'Include items on the map in the economy count.'},
 {id:'count_in_player',label:'Count on players',help:'Include player-held items in the economy count.'},
 {id:'crafted',label:'Crafted',help:'Marks a crafted item in the economy definition. Preserve the original unless you understand its spawning behavior.'},
 {id:'deloot',label:'Dynamic event loot',help:'Marks loot associated with dynamic events. Changing this can affect normal loot placement.'}
];
export const classificationFields=[
 {id:'category',label:'Category',help:'General loot grouping used by the map economy.'},
 {id:'usage',label:'Usage',help:'Eligible location usage classifications, such as Town or Military.'},
 {id:'value',label:'Value',help:'Map-defined value classifications, such as loot tiers.'},
 {id:'tag',label:'Tag',help:'Additional map-defined loot placement limiter.'}
];
export function attributeSlots(entry){
 const result=[];
 const flags=Array.from(entry.children).filter(n=>n.localName==='flags'&&!n.namespaceURI);
 for(const f of flagFields){const n=flags.length===1?flags[0]:null;if(n?.hasAttribute(f.id))result.push({...f,key:'flags:'+f.id,kind:'flag',node:n,attr:f.id,value:n.getAttribute(f.id)});}
 for(const f of classificationFields){const nodes=Array.from(entry.children).filter(n=>n.localName===f.id&&!n.namespaceURI);nodes.forEach((n,i)=>{if(n.hasAttribute('name')&&!n.children.length)result.push({...f,key:f.id+':'+i,kind:'classification',node:n,attr:'name',value:n.getAttribute('name')});});}
 return result;
}
export function applyItem(entry,numeric,attrs){
 const slots=new Map(attributeSlots(entry).map(s=>[s.key,s])),pending=[];
 for(const [key,value] of Object.entries(attrs)){const s=slots.get(key);if(!s)throw Error('Unknown or unsupported attribute '+key);if(value===s.value)continue;if(s.kind==='flag'&&!/^[01]$/.test(value))throw Error(s.label+': choose 0 or 1.');if(s.kind==='classification'&&(!value.trim()||value.length>128||/[\u0000-\u001f<>]/.test(value)))throw Error(s.label+': enter a nonempty classification name (maximum 128 characters).');pending.push([s,value]);}
 const n=applyValues(entry,numeric);
 for(const [s,value] of pending)s.node.setAttribute(s.attr,value);
 return n+pending.length;
}
export function itemSnapshot(entry){
 return Object.fromEntries([...fields.flatMap(f=>{const n=fieldNode(entry,f.id);return n?[[f.id,n.textContent]]:[];}),...attributeSlots(entry).map(s=>[s.key,s.value])]);
}

export const bulkFields=['nominal','min','lifetime','restock'];
export function planBulk(doc,indices,field,operation,amount){
 if(!bulkFields.includes(field)||!['set','percent'].includes(operation))throw Error('Choose a supported field and operation.');
 if(typeof amount!=='string'||!amount.trim()||!(/^-?\d+(\.\d+)?$/).test(amount.trim()))throw Error('Enter a numeric adjustment.');
 const num=Number(amount);if(!Number.isFinite(num)||operation==='percent'&&(num< -100||num>10000))throw Error('Percentage must be between -100 and 10000.');
 if(operation==='set'){const err=checkNumber(field,amount.trim());if(err)throw Error(err);}
 const all=entriesOf(doc),unique=[...new Set(indices)];
 if(!unique.length)throw Error('Select at least one item.');
 const rows=[];let skipped=0,unchanged=0;
 for(const index of unique){
  if(!Number.isInteger(index)||!all[index])throw Error('Selection is no longer valid.');
  const entry=all[index],node=fieldNode(entry,field),before=node?.textContent.trim();
  if(!node||checkNumber(field,before)){skipped++;continue;}
  const after=operation==='set'?String(num):String(Math.round(Number(before)*(1+num/100)));
  const err=checkNumber(field,after);if(err)throw Error((entry.getAttribute('name')||'Entry '+index)+': '+err);
  if(Number(before)===Number(after)){unchanged++;continue;}
  const clone=entry.cloneNode(true);applyValues(clone,{[field]:after});
  rows.push({index,name:entry.getAttribute('name')||'(unnamed)',field,before,after,warnings:reviewEntry(clone)});
 }
 return {field,selected:unique.length,rows,skipped,unchanged};
}
export function applyBulk(doc,plan){
 const all=entriesOf(doc),seen=new Set(),pending=[];
 for(const row of plan.rows){const entry=all[row.index],node=entry&&fieldNode(entry,plan.field);
  if(seen.has(row.index)||!bulkFields.includes(plan.field)||row.field!==plan.field||!node||node.textContent.trim()!==row.before||checkNumber(plan.field,row.after))throw Error('Preview is stale or invalid. Generate a new preview.');
  seen.add(row.index);pending.push([node,row.after]);
 }
 for(const [node,value] of pending)node.textContent=value;
 return pending.length;
}
