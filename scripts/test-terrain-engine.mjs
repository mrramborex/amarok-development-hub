import assert from 'node:assert/strict';
import {chernarus,inBounds,worldToNormalized,normalizedToWorld,worldDistance} from '../src/lib/terrain-engine.mjs';
assert.deepEqual(worldToNormalized({x:0,z:0}),{u:0,v:1});
assert.deepEqual(worldToNormalized({x:15360,z:15360}),{u:1,v:0});
assert.deepEqual(worldToNormalized({x:0,z:15360}),{u:0,v:0});
assert.deepEqual(worldToNormalized({x:15360,z:0}),{u:1,v:1});
assert.deepEqual(normalizedToWorld({u:.5,v:.5}),{x:7680,z:7680});
for(const p of [{x:123.456,z:14567.89},{x:0,z:0},{x:15360,z:15360}]){const q=normalizedToWorld(worldToNormalized(p));assert.ok(Math.abs(p.x-q.x)<1e-8&&Math.abs(p.z-q.z)<1e-8);}
assert.equal(worldDistance({x:0,z:0},{x:300,z:400}),500);
assert.equal(inBounds({x:-1,z:0}),false);
assert.equal(inBounds({x:NaN,z:0}),false);
assert.throws(()=>normalizedToWorld({u:1.01,v:0}),RangeError);
assert.throws(()=>worldToNormalized({x:15361,z:0}),RangeError);
assert.deepEqual(normalizedToWorld({u:.25,v:.25},{width:800,height:400}),{x:200,z:300});
assert.equal(chernarus.imageryEnabled,false);
console.log('Terrain mathematical calibration checks passed; imagery alignment not verified.');
