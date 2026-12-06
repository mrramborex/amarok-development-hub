import {loadManagement} from './management-data.mjs';
const {projects,m}=await loadManagement();
console.log('Management registry validated: '+projects.length+' projects, '+m.acceptance.length+' acceptance records, '+m.carryovers.length+' carryovers');
