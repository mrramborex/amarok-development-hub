import {readFile} from 'node:fs/promises';
const read=async n=>JSON.parse(await readFile(new URL('../src/data/'+n,import.meta.url),'utf8'));
const projects=await read('projects.json'), docs=await read('documentation.json');
const ids=new Set(projects.map(p=>p.id));
for(const id of Object.keys(docs))if(!ids.has(id))throw Error('Unknown documentation project '+id);
for(const p of projects){
 const d=docs[p.id];
 if(!d||!['pending','partial','published'].includes(d.status)||!Array.isArray(d.sections))throw Error('Invalid documentation record '+p.id);
 if(d.status==='pending'&&d.sections.length)throw Error('Pending record has sections '+p.id);
 if(d.status!=='pending'&&!d.sections.length)throw Error('Empty guide '+p.id);
 for(const s of d.sections)if(!s.title||!['confirmed','guidance','pending'].includes(s.state)||!Array.isArray(s.paragraphs)||!s.paragraphs.length||s.paragraphs.some(t=>typeof t!=='string'||!t.trim()))throw Error('Invalid section '+p.id);
 if(d.status==='published'&&d.sections.some(s=>s.state==='pending'))throw Error('Incomplete published guide '+p.id);
}
console.log('Documentation registry validated: '+projects.length+' projects');
