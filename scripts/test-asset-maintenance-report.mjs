import assert from 'node:assert/strict';
import {assess} from './asset-maintenance-report.mjs';
const sources=['chernarusplus','enoch','sakhal','nasdara'].flatMap(t=>['types.xml','mapgroupproto.xml'].map(f=>({sourceId:t+':'+f,status:'verified',count:1})));
const fixture=()=>({vanilla:{report:structuredClone(sources),records:sources.map((s,i)=>({sourceId:s.sourceId,name:'Object'+i}))},catalog:{records:[{}],officialSourcesVerified:8,stats:{providerRecords:1,officialNames:8,exactNames:1,uniqueImageMatches:1},rejectedImages:0},images:{sampled:1,successfulHeadChecks:1,issues:[]},steps:{classnames:'success',catalog:'success',images:'success'}});
const cases=[
 ['valid small catalog','warning',()=>{}],
 ['missing official source','failed',x=>x.vanilla.report.pop()],
 ['duplicate source','failed',x=>x.vanilla.report[7]=x.vanilla.report[0]],
 ['missing official records','failed',x=>x.vanilla.records=[]],
 ['unavailable provider','failed',x=>x.catalog.sourceStatus='unavailable'],
 ['inconsistent catalog counts','failed',x=>x.catalog.stats.providerRecords=99],
 ['missing image report','failed',x=>x.images=null],
 ['all image checks failed','failed',x=>{x.images.successfulHeadChecks=0;x.images.issues=[{}]}],
 ['failed acquisition step','failed',x=>x.steps.catalog='failure'],
 ['partial image failure','warning',x=>{x.images.sampled=2;x.images.issues=[{}]}],
 ['missing data','failed',x=>{x.vanilla=null;x.catalog=null;x.images=null}]
];
for(const [label,status,mutate] of cases){const x=fixture();mutate(x);assert.equal(assess(x).status,status,label);console.log('PASS: '+label);}
console.log('Asset maintenance report tests: '+cases.length+'/'+cases.length+' PASS');
