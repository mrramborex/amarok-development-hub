import {writeFile,rename} from 'node:fs/promises';
import {loadInputs,acquire,compareSnapshot} from './workshop-health.mjs';
const {items,old}=await loadInputs();
if(process.argv.includes('--validate')){console.log('Validated '+items.length+' associations');process.exit(0);}
const next={items:{}};
for(const item of items){
 const result=await acquire(item);
 if(result.status!=='verified')throw Error(item.projectId+': '+result.reason);
 const previous=old.items[item.projectId],comparison=compareSnapshot(previous,result.snapshot);
 if(comparison.status==='identity-mismatch')throw Error('Accepted Workshop identity mismatch');
 next.items[item.projectId]=comparison.status==='unchanged'?previous:{...result.snapshot,syncedAt:new Date().toISOString()};
}
if(JSON.stringify(next)===JSON.stringify(old)){console.log('No substantive Workshop metadata changes');process.exit(0);}
const tmp=new URL('../src/data/workshop-cache.tmp',import.meta.url);
await writeFile(tmp,JSON.stringify(next,null,2)+'\n');await rename(tmp,new URL('../src/data/workshop-cache.json',import.meta.url));
