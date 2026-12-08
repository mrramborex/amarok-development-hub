// Read-only placement geometry diagnostics. Not collision detection.
export function inspectDuplicates(records,radius=0.5){
 if(!Array.isArray(records)||records.length>10000||!Number.isFinite(radius)||radius<0||radius>100)throw Error('Use up to 10,000 records and a radius from 0 to 100 metres.');
 const exact=new Map(),points=[],groups=[],nearby=[];let pairCount=0,checks=0,limited=false;
 for(const r of records){if(!Array.isArray(r.pos)||r.pos.length!==3||!r.pos.every(Number.isFinite)||!Array.isArray(r.ypr)||r.ypr.length!==3||!r.ypr.every(Number.isFinite)||typeof r.name!=='string')throw Error('Invalid placement record.');
 const key=JSON.stringify([r.name,r.pos,r.ypr,r.scale??null]);if(!exact.has(key))exact.set(key,[]);exact.get(key).push(r.index);points.push({...r,key});}
 for(const indices of exact.values())if(indices.length>1)groups.push({indices,count:indices.length});
 const duplicateRecords=groups.reduce((n,g)=>n+g.count,0),extraRecords=groups.reduce((n,g)=>n+g.count-1,0);
 if(radius>0){const bins=new Map();outer:for(const r of points){const b=r.pos.map(v=>Math.floor(v/radius));if(!b.every(Number.isSafeInteger)){limited=true;continue;}
 for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){const key=[b[0]+x,b[1]+y,b[2]+z].join(',');for(const p of bins.get(key)||[]){if(++checks>1000000){limited=true;break outer;}if(p.key===r.key)continue;const distance=Math.hypot(...r.pos.map((v,i)=>v-p.pos[i]));if(distance<=radius){pairCount++;if(nearby.length<500)nearby.push({a:p.index,b:r.index,aName:p.name,bName:r.name,distance});}}}
 const key=b.join(',');if(!bins.has(key))bins.set(key,[]);bins.get(key).push(r);}}
 return {placements:records.length,exactGroups:groups.length,duplicateRecords,extraRecords,groups,nearbyPairs:pairCount,nearby,omitted:pairCount-nearby.length,limited,radius};
}
