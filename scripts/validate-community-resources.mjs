import {readFile} from 'node:fs/promises';
const read=async n=>JSON.parse(await readFile(new URL('../src/data/'+n,import.meta.url),'utf8'));
const projects=await read('projects.json'),audiences=await read('community-resources.json'),ids=new Set(projects.map(p=>p.id)),slugs=new Set();
if(!Array.isArray(audiences)||audiences.length!==3)throw Error('Invalid audience registry');
for(const a of audiences){if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug)||slugs.has(a.slug)||!a.name||!a.tag||!a.description||!Array.isArray(a.projects)||!a.projects.length||new Set(a.projects).size!==a.projects.length||a.projects.some(id=>!ids.has(id))||!Array.isArray(a.guidance)||!a.guidance.length||a.guidance.some(t=>typeof t!=='string'||!t.trim()))throw Error('Invalid audience '+a.slug);slugs.add(a.slug);}
console.log('Community resource registry validated');
