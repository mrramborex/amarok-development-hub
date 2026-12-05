import { readFile, writeFile, rename } from 'node:fs/promises';
const manifestPath=new URL('../src/data/workshop-registry.json',import.meta.url);
const cachePath=new URL('../src/data/workshop-cache.json',import.meta.url);
const {items}=JSON.parse(await readFile(manifestPath,'utf8'));
const projects=JSON.parse(await readFile(new URL('../src/data/projects.json',import.meta.url),'utf8'));
const old=JSON.parse(await readFile(cachePath,'utf8'));
const next={items:{}},seen=new Set();
for(const item of items){
 const p=projects.find(p=>p.id===item.projectId);
 if(!p||p.url!==item.url||item.url!=='https://steamcommunity.com/sharedfiles/filedetails/?id='+item.itemId||!/^\d+$/.test(item.itemId)||seen.has(item.itemId))throw Error('Invalid association '+item.projectId);
 seen.add(item.itemId);
}
if(process.argv.includes('--validate')){console.log('Validated '+items.length+' associations');process.exit(0);}
for(const item of items){
 const body=new URLSearchParams({itemcount:'1','publishedfileids[0]':item.itemId});
 const res=await fetch('https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/',{method:'POST',body,signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error('HTTP '+res.status);
 const row=(await res.json()).response?.publishedfiledetails?.[0];
 if(!row||Number(row.result)!==1||String(row.publishedfileid)!==item.itemId||Number(row.consumer_app_id)!==item.appId||Number(row.visibility)!==0)throw Error('Workshop identity or visibility check failed');
 const snapshot={itemId:item.itemId,syncedAt:new Date().toISOString()};
 for(const k of ['subscriptions','favorited','views','time_updated'])if(Number.isSafeInteger(row[k])&&row[k]>=0)snapshot[k]=row[k];
 next.items[item.projectId]=snapshot;
}
const tmp=new URL('../src/data/workshop-cache.tmp',import.meta.url);
await writeFile(tmp,JSON.stringify(next,null,2)+'\n');await rename(tmp,cachePath);
