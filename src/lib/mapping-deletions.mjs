import {decodeDze} from './dze-decoder.mjs';
const bounds={chernarusplus:15360,enoch:12800,sakhal:15360,nasdara:16384};
export function inspectDeletions(bytes){
 const d=decodeDze(bytes);if(d.status!=='decoded-observed-v8')return d;
 const terrain=d.terrain.toLowerCase(),bound=Object.hasOwn(bounds,terrain)?bounds[terrain]:null,seen=new Map(),identities=new Set();let modelOnly=0,unidentified=0,outside=0,duplicates=0;
 const rows=d.deletions.map(r=>{const key=JSON.stringify([r.classname,r.model,r.pos]);const duplicateOf=seen.get(key);if(duplicateOf===undefined)seen.set(key,r.index);else duplicates++;
 if(!r.classname&&r.model)modelOnly++;if(!r.classname&&!r.model)unidentified++;else identities.add(JSON.stringify([r.classname,r.model]));const outOfBounds=bound===null?null:r.pos[0]<0||r.pos[0]>bound||r.pos[2]<0||r.pos[2]>bound;if(outOfBounds)outside++;
 return {...r,duplicateOf:duplicateOf??null,outOfBounds};});
 return {status:d.status,version:d.version,terrain:d.terrain,placementCount:d.placementCount,deletionCount:d.deletionCount,uniqueIdentifiers:identities.size,modelOnly,unidentified,duplicateRecords:duplicates,outsideBounds:bound===null?null:outside,bytesRead:d.bytesRead,byteLength:d.byteLength,rows,limitations:d.limitations};
}
export function deletionExample(includeUnidentified=false){
 const enc=new TextEncoder(),parts=[],u=n=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,n,true);parts.push(a);},f=n=>{const a=new Uint8Array(4);new DataView(a.buffer).setFloat32(0,n,true);parts.push(a);},s=t=>{const a=enc.encode(t);u(a.length);parts.push(a);},v=(x,y,z)=>{u(3);f(x);f(y);f(z);};
 s('EditorBinned');u(8);s('ChernarusPlus');v(0,0,0);s('');u(1);s('');u(0);u(0);u(1);
 s('Apple');s('Apple');v(100,20,100);v(0,0,0);f(1);[28,0,0,1,1,0].forEach(u);s('');u(0);
 u(includeUnidentified?4:3);for(const [name,model,x] of [['Example_Tree','example/tree.p3d',100],['','example/rock.p3d',200],['','example/rock.p3d',200],...(includeUnidentified?[['','',300]]:[])]){s(name);v(x,20,100);u(0);s(model);}u(0);
 const result=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let offset=0;for(const p of parts){result.set(p,offset);offset+=p.length;}return result;
}
