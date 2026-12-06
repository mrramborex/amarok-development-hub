import {readFile} from 'node:fs/promises';
const read=async n=>JSON.parse(await readFile(new URL('../src/data/'+n,import.meta.url),'utf8'));
const projects=await read('projects.json'),tools=await read('developer-tools.json'),ids=new Set(projects.map(p=>p.id)),seen=new Set();
if(!Array.isArray(tools)||!tools.length)throw Error('Empty developer tools registry');
for(const t of tools){if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(t.id)||seen.has(t.id)||!ids.has(t.projectId)||!t.title||!t.description||!/^6[A-H]$/.test(t.phase)||!['planned','development','available'].includes(t.status)||!Array.isArray(t.formats)||t.formats.some(f=>typeof f!=='string'||!f.trim())||typeof t.localProcessing!=='boolean')throw Error('Invalid tool '+t.id);seen.add(t.id);}
console.log('Developer tools registry validated: '+tools.length+' utilities');
