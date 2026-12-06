import {validateText,browserXML} from './validation.mjs';
export const eventFields=[
 ['nominal','Nominal','Desired event population; meaning depends on event limit mode.'],
 ['min','Minimum','Lower event population parameter. Some event modes interpret counts differently.'],
 ['max','Maximum','Upper event population parameter; consult the event mode before changing.'],
 ['lifetime','Lifetime (seconds)','Event lifetime parameter; actual cleanup depends on event behavior.'],
 ['restock','Restock (seconds)','Replenishment or cooldown timing, depending on event type.'],
 ['saferadius','Safe radius (meters)','Distance parameter used for safe event placement.'],
 ['distanceradius','Distance radius (meters)','Distance parameter used in event placement or activation, depending on event type.'],
 ['cleanupradius','Cleanup radius (meters)','Distance parameter used in cleanup decisions.'],
 ['active','Active','1 enables the event; 0 disables spawning through this definition.']
];
export function openEvents(text){
 const r=validateText(text,'xml',browserXML);
 if(r.status!=='valid')throw Error(r.diagnostics.map(d=>d.message).join('; '));
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.documentElement.localName!=='events'||doc.documentElement.namespaceURI)throw Error('Expected an unnamespaced events root.');
 return doc;
}
export function eventEntries(doc){return Array.from(doc.documentElement.children).filter(n=>n.localName==='event'&&!n.namespaceURI);}
export function eventNode(entry,key){const nodes=Array.from(entry.children).filter(n=>n.localName===key&&!n.namespaceURI);return nodes.length===1&&Array.from(nodes[0].childNodes).every(n=>n.nodeType===3)?nodes[0]:null;}
export function eventSnapshot(entry){return Object.fromEntries(eventFields.flatMap(([id])=>{const n=eventNode(entry,id);return n?[[id,n.textContent]]:[];}));}
export function applyEvent(entry,values){
 const pending=[];
 for(const [id,value] of Object.entries(values)){
  if(!eventFields.some(f=>f[0]===id))throw Error('Unsupported setting '+id);
  const node=eventNode(entry,id);if(!node)throw Error('Missing or complex setting '+id);
  if(node.textContent.trim()===value)continue;
  if(!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value))||Number(value)>2147483647||(id==='active'&&!/^[01]$/.test(value)))throw Error(id+': enter '+(id==='active'?'0 or 1.':'a whole number from 0 to 2147483647.'));
  pending.push([node,value]);
 }
 for(const [node,value] of pending)node.textContent=value;
 return pending.length;
}
export function eventWarnings(entry){
 const warnings=[],s=eventSnapshot(entry),n=k=>s[k]!==undefined&&/^\d+$/.test(s[k].trim())?Number(s[k]):null;
 if(n('min')!==null&&n('max')!==null&&n('min')>n('max'))warnings.push('Minimum exceeds maximum; review the event limit mode.');
 if(n('nominal')!==null&&n('max')!==null&&n('nominal')>n('max'))warnings.push('Nominal exceeds maximum; verify the intended mode-specific behavior.');
 if(n('active')===0)warnings.push('Event is disabled in this definition.');
 return warnings;
}
export function inspectChildren(entry){return Array.from(entry.children).filter(n=>n.localName==='children'&&!n.namespaceURI).flatMap(n=>Array.from(n.children).filter(c=>c.localName==='child'&&!c.namespaceURI).map(c=>Object.fromEntries(Array.from(c.attributes,a=>[a.name,a.value]))));}
export function serializeEvents(doc){return new XMLSerializer().serializeToString(doc);}

export const modeFields=[
 ['position','Placement mode','Controls how event locations are selected. Fixed uses configured locations; other modes depend on the event system. Check the associated spawn configuration.'],
 ['limit','Limit mode','Controls which population the economy counts. Changing this can alter the meaning of nominal, min and max.']
];
export const eventFlagFields=[
 ['deletable','Deletable','Whether this event can be removed by applicable economy cleanup.'],
 ['init_random','Random initialization','Controls random initialization behavior for the event.'],
 ['remove_damaged','Remove damaged','Controls applicable removal of damaged event entities.']
];
export const childFields=[
 ['type','Entity classname','Classname of the child entity to spawn. Must exist in the game or installed mods.'],
 ['min','Child minimum','Child selection or population parameter. For ambient spawners this may be a percentage weight, not a minimum count.'],
 ['max','Child maximum','Child upper population parameter where applicable. A zero may have special meaning; check the event type.'],
 ['lootmin','Loot minimum','Lower loot population parameter for the child, where applicable.'],
 ['lootmax','Loot maximum','Upper loot population parameter for the child, where applicable.']
];
export function advancedSlots(entry){
 const out=[];
 for(const [id,label,help] of modeFields){const n=eventNode(entry,id);if(n)out.push({key:id,label,help,node:n,kind:'mode',value:n.textContent.trim()});}
 const flags=Array.from(entry.children).filter(n=>n.localName==='flags'&&!n.namespaceURI);
 if(flags.length===1)for(const [id,label,help] of eventFlagFields){const n=flags[0];if(n.hasAttribute(id))out.push({key:'flags:'+id,label,help,node:n,attr:id,kind:'flag',value:n.getAttribute(id)});}
 const groups=Array.from(entry.children).filter(n=>n.localName==='children'&&!n.namespaceURI);
 groups.forEach((group,g)=>Array.from(group.children).filter(n=>n.localName==='child'&&!n.namespaceURI).forEach((n,i)=>{
  for(const [id,label,help] of childFields)if(n.hasAttribute(id))out.push({key:'child:'+g+':'+i+':'+id,label:'Child '+(g+1)+'.'+(i+1)+' — '+label,help,node:n,attr:id,kind:id==='type'?'classname':'number',value:n.getAttribute(id)});
 }));
 return out;
}
export function applyAdvancedEvent(entry,numeric,advanced){
 const slots=new Map(advancedSlots(entry).map(s=>[s.key,s])),pending=[];
 for(const [key,value] of Object.entries(advanced)){
  const s=slots.get(key);if(!s)throw Error('Missing or unsupported setting '+key);
  if(value===s.value)continue;
  if(s.kind==='flag'&&!/^[01]$/.test(value))throw Error(s.label+': choose 0 or 1.');
  if(s.kind==='mode'&&!((key==='position'?['fixed','random','player']:['child','parent','mixed']).includes(value)))throw Error(s.label+': choose a supported mode. Existing custom values can be retained unchanged.');
  if(s.kind==='classname'&&(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)||value.length>128))throw Error(s.label+': enter a nonempty classname using letters, digits and underscores.');
  if(s.kind==='number'&&(!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value))||Number(value)>2147483647))throw Error(s.label+': enter a nonnegative whole number.');
  pending.push([s,value]);
 }
 const count=applyEvent(entry,numeric);
 for(const [s,value] of pending){if(s.attr)s.node.setAttribute(s.attr,value);else s.node.textContent=value;}
 return count+pending.length;
}
export function fullEventSnapshot(entry){return {...eventSnapshot(entry),...Object.fromEntries(advancedSlots(entry).map(s=>[s.key,s.value]))};}
export function advancedWarnings(entry){
 const warnings=eventWarnings(entry);
 inspectChildren(entry).forEach((c,i)=>{for(const [lo,hi] of [['min','max'],['lootmin','lootmax']])if(/^\d+$/.test(c[lo]??'')&&/^\d+$/.test(c[hi]??'')&&Number(c[lo])>Number(c[hi]))warnings.push('Child '+(i+1)+': '+lo+' exceeds '+hi+'. Review event-specific limits; ambient child min can be a weight rather than a count.');});
 return warnings;
}

function eventBulkValid(id,value){
 return eventFields.some(f=>f[0]===id)&&typeof value==='string'&&/^\d+$/.test(value)&&Number.isSafeInteger(Number(value))&&Number(value)<=2147483647&&(id!=='active'||/^[01]$/.test(value));
}
export function planEventBulk(doc,indices,field,operation,amount){
 if(!eventFields.some(f=>f[0]===field)||!['set','percent'].includes(operation)||field==='active'&&operation!=='set')throw Error('Choose a supported adjustment; activation requires a fixed value.');
 if(typeof amount!=='string'||! /^-?\d+(\.\d+)?$/.test(amount.trim()))throw Error('Enter a numeric adjustment.');
 const num=Number(amount);
 if(!Number.isFinite(num)||operation==='percent'&&(num< -100||num>10000)||operation==='set'&&!eventBulkValid(field,amount.trim()))throw Error('Invalid adjustment. Use a nonnegative whole number (0 or 1 for active), or a percentage from -100 to 10000.');
 const all=eventEntries(doc),unique=[...new Set(indices)];if(!unique.length)throw Error('Select at least one event.');
 const rows=[];let skipped=0,unchanged=0;
 for(const index of unique){if(!Number.isInteger(index)||!all[index])throw Error('Selection is no longer valid.');const entry=all[index],node=eventNode(entry,field),before=node?.textContent.trim();if(!node||!eventBulkValid(field,before)){skipped++;continue;}const after=String(operation==='set'?num:Math.round(Number(before)*(1+num/100)));if(!eventBulkValid(field,after))throw Error('Proposed value out of range for '+(entry.getAttribute('name')||'entry '+(index+1)));if(Number(before)===Number(after)){unchanged++;continue;}const clone=entry.cloneNode(true);applyEvent(clone,{[field]:after});rows.push({index,name:entry.getAttribute('name')||'(unnamed)',field,before,after,warnings:advancedWarnings(clone)});}
 return {field,rows,selected:unique.length,skipped,unchanged};
}
export function applyEventBulk(doc,plan){
 const all=eventEntries(doc),seen=new Set(),pending=[];
 for(const row of plan.rows){const entry=all[row.index],node=entry&&eventNode(entry,plan.field);if(seen.has(row.index)||row.field!==plan.field||!node||node.textContent.trim()!==row.before||!eventBulkValid(plan.field,row.after))throw Error('Preview is stale or invalid. Generate another preview.');seen.add(row.index);pending.push([node,row.after]);}
 for(const [node,value] of pending)node.textContent=value;
 return pending.length;
}
