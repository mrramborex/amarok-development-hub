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
