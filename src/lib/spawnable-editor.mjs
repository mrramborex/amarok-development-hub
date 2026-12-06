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
 return out;
}
export function spawnPresets(entry){return ['attachments','cargo'].flatMap(kind=>children(entry,kind).flatMap((g,i)=>children(g,'preset').map(p=>({group:kind+' group '+(i+1),attributes:Object.fromEntries(Array.from(p.attributes,a=>[a.name,a.value]))}))));}
export function spawnSnapshot(entry){return Object.fromEntries(spawnSlots(entry).map(s=>[s.key,s.value]));}
export function applySpawn(entry,values){
 const slots=new Map(spawnSlots(entry).map(s=>[s.key,s])),pending=[];
 for(const [key,value] of Object.entries(values)){const s=slots.get(key);if(!s)throw Error('Missing or unsupported field '+key);if(value===s.value)continue;
 if(s.kind==='chance'&&(!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)||!Number.isFinite(Number(value))||Number(value)>1))throw Error(s.label+': enter a decimal from 0 to 1 (0% to 100%).');
 if(s.kind==='name'&&(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)||value.length>128))throw Error(s.label+': enter a classname using letters, digits and underscores.');
 pending.push([s,value]);}
 for(const [s,value] of pending)s.node.setAttribute(s.attr,value);
 return pending.length;
}
export function serializeSpawn(doc){return new XMLSerializer().serializeToString(doc);}
