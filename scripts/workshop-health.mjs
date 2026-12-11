import {readFile} from 'node:fs/promises';
export const fields=['subscriptions','favorited','views','time_updated'];
export function validateRegistry(items,projects){
 if(!Array.isArray(items)||!items.length||!Array.isArray(projects))throw Error('Empty or invalid Workshop registry');
 const ids=new Set(),projectIds=new Set();
 for(const item of items){
  const p=projects.find(p=>p.id===item.projectId);
  if(!p||p.url!==item.url||item.url!=='https://steamcommunity.com/sharedfiles/filedetails/?id='+item.itemId||typeof item.itemId!=='string'||!/^\d+$/.test(item.itemId)||item.appId!==221100||ids.has(item.itemId)||projectIds.has(item.projectId))throw Error('Invalid association '+item.projectId);
  ids.add(item.itemId);projectIds.add(item.projectId);
 }
}
export function inspectRow(item,row){
 if(!row)return {status:'unverified',reason:'Missing API record'};
 if(String(row.publishedfileid)!==item.itemId)return {status:'unverified',reason:'Workshop identity mismatch'};
 if(Number(row.result)!==1)return {status:'unavailable',reason:'Steam result '+row.result};
 if(Number(row.consumer_app_id)!==item.appId||Number(row.visibility)!==0)return {status:'unverified',reason:'Application or public visibility mismatch'};
 const snapshot={itemId:item.itemId};
 for(const k of fields)if(Number.isSafeInteger(row[k])&&row[k]>=0)snapshot[k]=row[k];
 if(!Number.isSafeInteger(snapshot.time_updated)||snapshot.time_updated===0)return {status:'unverified',reason:'Missing valid update timestamp'};
 return {status:'verified',snapshot};
}
export function compareSnapshot(old,next){
 if(!old)return {status:'initial',changes:[]};
 if(old.itemId!==next.itemId)return {status:'identity-mismatch',changes:[]};
 const changes=fields.filter(k=>old[k]!==next[k]).map(k=>({field:k,before:old[k]??null,after:next[k]??null}));
 return {status:changes.length?'changed':'unchanged',changes};
}
export async function acquire(item,fetcher=fetch){
 try{
 const body=new URLSearchParams({itemcount:'1','publishedfileids[0]':item.itemId});
 const res=await fetcher('https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/',{method:'POST',body,redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!res.ok)return {status:'transient',reason:'HTTP '+res.status};
 const reader=res.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1024*1024)throw Error('Steam response exceeds limit');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
 const parsed=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 return inspectRow(item,parsed.response?.publishedfiledetails?.[0]);
 }catch(e){return {status:'transient',reason:String(e.message)};}
}
export async function loadInputs(){
 const load=async n=>JSON.parse(await readFile(new URL('../src/data/'+n,import.meta.url),'utf8'));
 const {items}=await load('workshop-registry.json'),projects=await load('projects.json'),old=await load('workshop-cache.json');
 validateRegistry(items,projects);
 if(!old.items||typeof old.items!=='object'||Array.isArray(old.items))throw Error('Invalid accepted Workshop snapshot');
 return {items,old};
}
