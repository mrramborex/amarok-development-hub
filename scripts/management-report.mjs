import {loadManagement} from './management-data.mjs';
const {projects,m}=await loadManagement();
console.log('AMAROK DEVELOPMENT — MANAGEMENT REPORT');
console.table(projects.map(p=>{const r=m.projects.find(x=>x.projectId===p.id);return {id:p.id,name:p.name,status:p.status,version:p.version||'—',acceptedMilestones:r.milestones.filter(x=>x.state==='accepted').length,recordedMilestones:r.milestones.length,unverifiedReleaseChecks:Object.values(r.releaseChecks).filter(x=>x==='unverified').length};}));
console.log('Outstanding and deferred tasks');
console.table(m.carryovers.filter(t=>t.state!=='closed').map(({id,title,state})=>({id,title,state})));
console.log('Acceptance history');
console.table(m.acceptance.map(t=>({project:t.projectId,test:t.test,phase:t.phase,result:t.passed+'/'+t.total})));
console.log('No percentages inferred from milestone counts. Unverified does not imply failure.');
