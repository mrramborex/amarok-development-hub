import {readFile} from 'node:fs/promises';
const read=async p=>JSON.parse(await readFile(new URL('../src/data/'+p,import.meta.url),'utf8'));
const projects=await read('projects.json'), history=await read('release-history.json');
const ids=new Set(projects.map(p=>p.id));
for(const [id,entries] of Object.entries(history)){
 if(!ids.has(id)||!Array.isArray(entries))throw Error('Invalid project history '+id);
 const versions=new Set();
 for(const e of entries){
 if(!/^\d+\.\d+\.\d+$/.test(e.version)||versions.has(e.version)||!['release','preview','milestone'].includes(e.kind)||!e.title||!Array.isArray(e.changes)||!e.changes.length)throw Error('Invalid entry '+id);
 versions.add(e.version);
 if(e.date!==null&&(!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||Number.isNaN(Date.parse(e.date))||new Date(e.date).toISOString().slice(0,10)!==e.date))throw Error('Invalid date '+id);
 for(const c of e.changes)if(!c.category||!Array.isArray(c.items)||!c.items.length||c.items.some(i=>typeof i!=='string'||!i.trim()))throw Error('Invalid changes '+id);
 }
 const p=projects.find(p=>p.id===id);
 if(entries.length&&p.version!==entries[0].version)throw Error('Current version mismatch '+id);
}
console.log('Release history validated');
