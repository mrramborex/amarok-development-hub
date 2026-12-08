import assert from 'node:assert/strict';import {decodeDze} from '../src/lib/dze-decoder.mjs';
const u=x=>{const b=Buffer.alloc(4);b.writeUInt32LE(x);return b;},f=x=>{const b=Buffer.alloc(4);b.writeFloatLE(x);return b;},s=x=>{const b=Buffer.from(x);return Buffer.concat([u(b.length),b]);},v=(x,y,z)=>Buffer.concat([u(3),f(x),f(y),f(z)]);
const header=Buffer.concat([s('EditorBinned'),u(8),s('ChernarusPlus'),v(0,0,0),s('synthetic'),u(1),s('synthetic'),u(0),u(0)]);
const placement=Buffer.concat([s('Apple'),s('Apple'),v(10,20,30),v(0,0,0),f(1),...[28,0,0,1,1,0].map(u),s('example.p3d'),u(0)]);
const deletion=Buffer.concat([s(''),v(10,20,30),u(0),s('example.p3d')]);
const sample=Buffer.concat([header,u(1),placement,u(1),deletion,u(0)]);
const r=decodeDze(sample);assert.equal(r.status,'decoded-observed-v8');assert.equal(r.placementCount,1);assert.equal(r.deletionCount,1);assert.equal(r.deletions[0].classname,'');assert.equal(r.deletions[0].model,'example.p3d');assert.equal(r.bytesRead,sample.length);assert.ok(!JSON.stringify(r).includes('synthetic'));
for(const b of [sample.subarray(0,-1),Buffer.concat([sample,u(0)]),Buffer.concat([header,u(10001)]),Buffer.concat([header,u(1),placement,u(0),u(1)])]){const x=decodeDze(b);assert.equal(x.status,'blocked');assert.ok(!('deletionCount'in x));}
assert.equal(decodeDze(Buffer.concat([header,u(1),placement,u(0),u(0)])).deletionCount,0);console.log('Bounded DZE decoder synthetic assertions passed');

const alternate=Buffer.concat([s('Apple'),s('Apple'),v(10,20,30),v(0,0,0),f(1),...[8208,0,0,0,1,0].map(u),s('example.p3d'),u(0)]);
const mixed=decodeDze(Buffer.concat([header,u(2),placement,alternate,u(1),deletion,u(0)]));assert.equal(mixed.status,'decoded-observed-v8');assert.equal(mixed.placementCount,2);assert.equal(mixed.deletionCount,1);assert.equal(mixed.placements[1].flags[0],8208);
const unknown=Buffer.concat([s('Apple'),s('Apple'),v(10,20,30),v(0,0,0),f(1),...[9999,0,0,0,1,0].map(u),s('example.p3d'),u(0)]);const blocked=decodeDze(Buffer.concat([header,u(1),unknown,u(0),u(0)]));assert.equal(blocked.status,'blocked');assert.match(blocked.reason,/placement #1/);assert.ok(!('deletionCount'in blocked));

const unidentified=Buffer.concat([s(''),v(10,20,30),u(0),s('')]);const unidentifiedResult=decodeDze(Buffer.concat([header,u(2),placement,alternate,u(2),unidentified,deletion,u(0)]));assert.equal(unidentifiedResult.status,'decoded-observed-v8');assert.equal(unidentifiedResult.deletionCount,2);assert.equal(unidentifiedResult.deletions[0].classname,'');assert.equal(unidentifiedResult.deletions[0].model,'');assert.deepEqual(unidentifiedResult.deletions[0].pos,[10,20,30]);
