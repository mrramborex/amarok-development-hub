import {validateText,browserXML} from './validation.mjs';
export const referenceRevision='69c98ce6d86f05aa1c19484007e450b0a4718957';
export const reference=Object.freeze([["AnimalMaxCount","0","200","Population"],["CleanupAvoidance","0","100","Cleanup"],["CleanupLifetimeDeadAnimal","0","1200","Cleanup"],["CleanupLifetimeDeadInfected","0","330","Cleanup"],["CleanupLifetimeDeadPlayer","0","3600","Cleanup"],["CleanupLifetimeDefault","0","45","Cleanup"],["CleanupLifetimeLimit","0","50","Cleanup"],["CleanupLifetimeRuined","0","330","Cleanup"],["FlagRefreshFrequency","0","432000","Territory"],["FlagRefreshMaxDuration","0","3456000","Territory"],["FoodDecay","0","1","Environment"],["IdleModeCountdown","0","60","Idle"],["IdleModeStartup","0","1","Idle"],["InitialSpawn","0","100","Economy"],["LootDamageMax","1","0.82","Loot"],["LootDamageMin","1","0.0","Loot"],["LootProxyPlacement","0","1","Loot"],["LootSpawnAvoidance","0","100","Loot"],["RespawnAttempt","0","2","Economy"],["RespawnLimit","0","20","Economy"],["RespawnTypes","0","12","Economy"],["RestartSpawn","0","0","Economy"],["SpawnInitial","0","1200","Economy"],["TimeHopping","0","60","Connection"],["TimeLogin","0","15","Connection"],["TimeLogout","0","15","Connection"],["TimePenalty","0","20","Connection"],["WorldWetTempUpdate","0","1","Environment"],["ZombieMaxCount","0","1000","Population"],["ZoneSpawnDist","0","300","Zones"]].map(([name,type,value,category])=>Object.freeze({name,type,value,category})));
const known=new Map(reference.map(r=>[r.name,r]));
export function checkGlobal(type,value){
 if(typeof value!=='string')return 'Expected text value.';
 if(type==='0')return /^-?\d+$/.test(value)&&Number.isSafeInteger(Number(value))&&Number(value)>=-2147483648&&Number(value)<=2147483647?'':'Expected signed 32-bit integer.';
 if(type==='1')return /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)&&Number.isFinite(Number(value))?'':'Expected finite decimal number.';
 return 'Unsupported variable type; preserved without editing.';
}
export function openGlobals(text){
 const report=validateText(text,'xml',browserXML);
 if(report.status!=='valid')throw Error(report.diagnostics.map(d=>d.message).join('; '));
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.documentElement.localName!=='variables'||doc.documentElement.namespaceURI)throw Error('Expected unnamespaced variables root.');
 return doc;
}
export function globalEntries(doc){
 const nodes=Array.from(doc.documentElement.children).filter(n=>n.localName==='var'&&!n.namespaceURI);
 const counts=new Map();for(const n of nodes){const name=n.getAttribute('name');counts.set(name,(counts.get(name)||0)+1);}
 return nodes.map((node,index)=>{
 const name=node.getAttribute('name'),type=node.getAttribute('type'),value=node.getAttribute('value'),ref=known.get(name);
 const editable=!!ref&&counts.get(name)===1&&type===ref.type&&value!==null&&!node.children.length&&Array.from(node.childNodes).every(n=>n.nodeType===3&&!n.textContent.trim());
 return {index,name,type,value,ref,editable};
 });
}
export function applyGlobals(doc,changes){
 const entries=globalEntries(doc),nodes=Array.from(doc.documentElement.children).filter(n=>n.localName==='var'&&!n.namespaceURI),pending=[],seen=new Set();
 for(const change of changes){
 const e=entries[change.index];
 if(!e?.editable||seen.has(change.index)||e.name!==change.name||e.value!==change.before)throw Error('Unsupported, duplicate or stale variable selection.');
 seen.add(change.index);
 const error=checkGlobal(e.type,change.after);if(error)throw Error(e.name+': '+error);
 if(e.name.startsWith('LootDamage')&&(Number(change.after)<0||Number(change.after)>1))throw Error('Loot damage must be between 0 and 1.');
 if(e.value!==change.after)pending.push([nodes[change.index],change.after]);
 }
 for(const [node,value] of pending)node.setAttribute('value',value);
 return pending.length;
}
export function serializeGlobals(doc){return new XMLSerializer().serializeToString(doc);}
