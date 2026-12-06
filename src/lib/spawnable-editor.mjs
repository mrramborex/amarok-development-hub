import {validateText,browserXML} from './validation.mjs';
const children=(n,name)=>Array.from(n.children).filter(c=>c.localName===name&&!c.namespaceURI);
export function openSpawnable(text){const r=validateText(text,'xml',browserXML);if(r.status!=='valid')throw Error(r.diagnostics.map(d=>d.message).join('; '));const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.documentElement.localName!=='spawnabletypes'||doc.documentElement.namespaceURI)throw Error('Expected an unnamespaced spawnabletypes root.');return doc;}
export function spawnEntries(doc){return children(doc.documentElement,'type');}
export function spawnSlots(entry){
 const out=[];
 for(const kind of ['attachments','cargo'])children(entry,kind).forEach((group,g)=>{
 const prefix=kind+':'+g,label=kind+' group '+(g+1);
 if(group.hasAttribute('chance'))out.push({key:prefix+':chance',label:label+' chance',kind:'chance',node:group,attr:'chance',value:group.getAttribute('chance')});
 children(group,'item').forEach((item,i)=>{for(const attr of ['name','chance'])if(item.hasAttribute(attr))out.push({key:prefix+':item:'+i+':'+attr,label:label+' · item '+(i+1)+' '+attr,kind:attr==='name'?'name':'chance',node:item,attr,value:item.getAttribute(attr)});});
 });
 const damage=children(entry,'damage');if(damage.length===1)for(const attr of ['min','max'])if(damage[0].hasAttribute(attr))out.push({key:'damage:'+attr,label:'Damage '+(attr==='min'?'minimum':'maximum'),kind:'damage',node:damage[0],attr,value:damage[0].getAttribute(attr)});
 for(const kind of ['attachments','cargo'])children(entry,kind).forEach((group,g)=>{if(group.hasAttribute('preset'))out.push({key:kind+':'+g+':preset',label:kind+' group '+(g+1)+' preset reference',kind:'preset',node:group,attr:'preset',value:group.getAttribute('preset')});});
 return out;
}
export function spawnPresets(entry){return ['attachments','cargo'].flatMap(kind=>children(entry,kind).flatMap((g,i)=>children(g,'preset').map(p=>({group:kind+' group '+(i+1),attributes:Object.fromEntries(Array.from(p.attributes,a=>[a.name,a.value]))}))));}
export function spawnSnapshot(entry){return {...Object.fromEntries(spawnSlots(entry).map(s=>[s.key,s.value])),...Object.fromEntries(spawnFlags(entry).map(f=>['flag:'+f.id,f.present?'1':'0']))};}
export function applySpawn(entry,values){
 const slots=new Map(spawnSlots(entry).map(s=>[s.key,s])),pending=[];
 for(const [key,value] of Object.entries(values)){const s=slots.get(key);if(!s)throw Error('Missing or unsupported field '+key);if(value===s.value)continue;
 if((s.kind==='chance'||s.kind==='damage')&&(!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)||!Number.isFinite(Number(value))||Number(value)>1))throw Error(s.label+': enter a decimal from 0 to 1 (0% to 100%).');
 if(s.kind==='name'&&(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)||value.length>128))throw Error(s.label+': enter a classname using letters, digits and underscores.');
 if(s.kind==='preset'&&(!value.trim()||value.length>128||/[<>\u0000-\u001f]/.test(value)))throw Error(s.label+': enter a nonempty preset name.');
 pending.push([s,value]);}
 for(const [s,value] of pending)s.node.setAttribute(s.attr,value);
 return pending.length;
}
export function serializeSpawn(doc){return new XMLSerializer().serializeToString(doc);}

export function spawnFlags(entry){
 return ['unique','hoarder'].map(id=>{const nodes=children(entry,id),simple=nodes.length===0||nodes.length===1&&nodes[0].attributes.length===0&&Array.from(nodes[0].childNodes).every(n=>n.nodeType===3&&!n.textContent.trim());return {id,present:nodes.length>0,editable:simple};});
}
export function spawnWarnings(entry){
 const slots=spawnSlots(entry),lo=slots.find(s=>s.key==='damage:min')?.value,hi=slots.find(s=>s.key==='damage:max')?.value,w=[];
 if(lo!==undefined&&hi!==undefined&&Number.isFinite(Number(lo))&&Number.isFinite(Number(hi))&&Number(lo)>Number(hi))w.push('Damage minimum exceeds maximum. Review the damage range.');
 return w;
}
export function applySpawnAdvanced(entry,values,flags){
 const known=new Map(spawnFlags(entry).map(f=>[f.id,f])),changes=[];
 for(const [id,value] of Object.entries(flags)){const f=known.get(id);if(!f||!f.editable||!['0','1'].includes(value))throw Error('Unsupported or complex marker '+id);if((value==='1')!==f.present)changes.push([id,value==='1']);}
 const count=applySpawn(entry,values);
 for(const [id,enable] of changes){if(enable)entry.appendChild(entry.ownerDocument.createElement(id));else children(entry,id)[0].remove();}
 return count+changes.length;
}

export const spawnBulkTargets=[
 ['attachment-group','Attachment group chances'],['attachment-item','Attachment item chances'],
 ['cargo-group','Cargo group chances'],['cargo-item','Cargo item chances'],
 ['damage-min','Minimum damage'],['damage-max','Maximum damage'],['damage-both','Both damage bounds']
];
const validFraction=v=>typeof v==='string'&&/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(v)&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=1;
function matchesBulk(s,target){
 if(target==='damage-both')return s.kind==='damage';
 if(target==='damage-min'||target==='damage-max')return s.key==='damage:'+target.slice(7);
 if(target==='attachment-group')return /^attachments:\d+:chance$/.test(s.key);
 if(target==='attachment-item')return /^attachments:\d+:item:\d+:chance$/.test(s.key);
 if(target==='cargo-group')return /^cargo:\d+:chance$/.test(s.key);
 return target==='cargo-item'&&/^cargo:\d+:item:\d+:chance$/.test(s.key);
}
export function planSpawnBulk(doc,indices,target,operation,amount){
 if(!spawnBulkTargets.some(t=>t[0]===target)||!['set','percent'].includes(operation))throw Error('Choose a supported target and adjustment.');
 if(typeof amount!=='string'||! /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(amount.trim()))throw Error('Enter a numeric adjustment.');
 const n=Number(amount);if(!Number.isFinite(n)||operation==='set'&&!validFraction(amount.trim())||operation==='percent'&&(n< -100||n>10000))throw Error('Use a fixed decimal from 0 to 1 or a signed percentage from -100 to 10000.');
 const all=spawnEntries(doc),unique=[...new Set(indices)];if(!unique.length)throw Error('Select at least one parent item.');
 const rows=[];let missing=0,invalid=0,unchanged=0,matched=0;
 for(const index of unique){
  if(!Number.isInteger(index)||!all[index])throw Error('Selection is no longer valid.');
  const entry=all[index],slots=spawnSlots(entry).filter(s=>matchesBulk(s,target));if(!slots.length){missing++;continue;}
  const changes={},local=[];
  for(const s of slots){matched++;if(!validFraction(s.value)){invalid++;continue;}const computed=operation==='set'?n:Number(s.value)*(1+n/100);
   if(!Number.isFinite(computed)||computed>1+1e-12||computed<0)throw Error('Proposed value outside 0–1 for '+(entry.getAttribute('name')||'entry '+(index+1))+' · '+s.label+'. Reduce the adjustment; values are not automatically capped.');
   const after=operation==='set'?amount.trim():String(Number(Math.min(1,computed).toFixed(6)));
   if(Number(after)===Number(s.value)){unchanged++;continue;}
   changes[s.key]=after;local.push({index,name:entry.getAttribute('name')||'(unnamed)',key:s.key,label:s.label,before:s.value,after});
  }
  if(local.length){const clone=entry.cloneNode(true);applySpawn(clone,changes);const warnings=spawnWarnings(clone);rows.push(...local.map(r=>({...r,warnings})));}
 }
 return {target,rows,selected:unique.length,matched,missing,invalid,unchanged};
}
export function applySpawnBulk(doc,plan){
 if(!spawnBulkTargets.some(t=>t[0]===plan.target))throw Error('Invalid bulk target.');
 const all=spawnEntries(doc),seen=new Set(),pending=[],cache=new Map();
 for(const row of plan.rows){
  const entry=all[row.index];if(!entry)throw Error('Preview is stale.');
  if(!cache.has(row.index))cache.set(row.index,new Map(spawnSlots(entry).map(s=>[s.key,s])));
  const s=cache.get(row.index).get(row.key),key=row.index+':'+row.key;
  if(seen.has(key)||!s||!matchesBulk(s,plan.target)||s.value!==row.before||!validFraction(row.after))throw Error('Preview is stale or invalid. Generate another preview.');
  seen.add(key);pending.push([s,row.after]);
 }
 for(const [s,value] of pending)s.node.setAttribute(s.attr,value);
 return pending.length;
}
