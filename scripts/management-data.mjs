import {readFile} from 'node:fs/promises';
const read=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
export function validTestId(value){return typeof value==='number'?Number.isSafeInteger(value)&&value>=1:typeof value==='string'&&/^[1-9]\d*[A-Z]{1,3}$/.test(value)&&Number.isSafeInteger(Number(value.match(/^\d+/)[0]));}
export async function loadManagement(){
 const projects=await read('src/data/projects.json'),m=await read('management/project-management.json');
 const ids=new Set(projects.map(p=>p.id)),seen=new Set(),tests=new Set(),tasks=new Set();
 if(m.schemaVersion!==1||!Array.isArray(m.projects)||!Array.isArray(m.carryovers)||!Array.isArray(m.acceptance))throw Error('Invalid management schema');
 const checkKeys=['package','installation','compatibility','testing','documentation','publication'];
 for(const p of m.projects){
 if(!ids.has(p.projectId)||seen.has(p.projectId)||!Array.isArray(p.milestones)||!Array.isArray(p.dependencies)||!['unverified','reviewed'].includes(p.dependencyReview))throw Error('Invalid management record '+p.projectId);
 seen.add(p.projectId);
 if(new Set(p.dependencies).size!==p.dependencies.length||p.dependencies.some(id=>!ids.has(id)||id===p.projectId))throw Error('Invalid dependency '+p.projectId);
 const titles=new Set();
 for(const s of p.milestones){if(!s.title||titles.has(s.title)||!['planned','active','accepted'].includes(s.state))throw Error('Invalid milestone '+p.projectId);titles.add(s.title);}
 if(!p.releaseChecks||Object.keys(p.releaseChecks).length!==checkKeys.length||checkKeys.some(k=>!['unverified','confirmed','not-applicable'].includes(p.releaseChecks[k])))throw Error('Invalid release checks '+p.projectId);
 }
 if(seen.size!==ids.size)throw Error('Missing management records');
 const graph=new Map(m.projects.map(p=>[p.projectId,p.dependencies]));
 const done=new Set(),stack=new Set();
 function visit(id){if(stack.has(id))throw Error('Dependency cycle '+id);if(done.has(id))return;stack.add(id);for(const d of graph.get(id))visit(d);stack.delete(id);done.add(id);}
 for(const id of ids)visit(id);
 for(const t of m.carryovers){if(!t.id||tasks.has(t.id)||!ids.has(t.projectId)||!t.title||!['open','deferred','closed'].includes(t.state))throw Error('Invalid carryover '+t.id);tasks.add(t.id);}
 for(const t of m.acceptance){const k=t.projectId+':'+t.test;if(!ids.has(t.projectId)||tests.has(k)||!validTestId(t.test)||!t.phase||!Number.isSafeInteger(t.passed)||!Number.isSafeInteger(t.total)||t.total<1||t.passed<0||t.passed>t.total)throw Error('Invalid acceptance '+k);tests.add(k);}
 return {projects,m};
}
