import {readFile} from 'node:fs/promises';
const read=async n=>JSON.parse(await readFile(new URL('../src/data/'+n,import.meta.url),'utf8'));
const projects=await read('projects.json'),news=await read('announcements.json');
const ids=new Set(projects.map(p=>p.id)),slugs=new Set();
if(!Array.isArray(news)||news.filter(n=>n.featured).length>1)throw Error('Invalid featured announcements');
for(const n of news){if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(n.slug)||slugs.has(n.slug)||!ids.has(n.projectId)||!['Release','Milestone','Development journal','Studio news'].includes(n.category)||!n.title||!n.summary||typeof n.featured!=='boolean'||!Array.isArray(n.body)||!n.body.length||n.body.some(t=>typeof t!=='string'||!t.trim()))throw Error('Invalid announcement '+n.slug);slugs.add(n.slug);if(n.date!==null&&(!/^\d{4}-\d{2}-\d{2}$/.test(n.date)||Number.isNaN(Date.parse(n.date))||new Date(n.date).toISOString().slice(0,10)!==n.date))throw Error('Invalid date '+n.slug);}
console.log('Announcement registry validated: '+news.length);
