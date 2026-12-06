import assert from 'node:assert/strict';
import {loadManagement,validTestId} from './management-data.mjs';
const {projects,m}=await loadManagement();
console.log('Management registry validated: '+projects.length+' projects, '+m.acceptance.length+' acceptance records, '+m.carryovers.length+' carryovers');

for(const id of [1,27,'27A','27B','16B','100AA'])assert.equal(validTestId(id),true,'valid test identifier '+id);
for(const id of [0,-1,1.5,'0A','027A','27a','27','27 A','27-A','A27',null,{},Number.MAX_SAFE_INTEGER+1,'9007199254740992A'])assert.equal(validTestId(id),false,'invalid test identifier '+String(id));
console.log('Management test identifier regression passed (20 assertions)');
