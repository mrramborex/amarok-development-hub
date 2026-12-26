import assert from 'node:assert/strict';
import {fetchPinnedBytes} from './fetch-pinned-bytes.mjs';
let calls=0;const waits=[];
const bytes=await fetchPinnedBytes('https://example.invalid','fixture',{fetcher:async()=>new Response(++calls<3?'unavailable':'verified',{status:calls<3?503:200}),sleep:async n=>waits.push(n)});
assert.equal(bytes.toString(),'verified');assert.equal(calls,3);assert.deepEqual(waits,[1000,2000]);
calls=0;await assert.rejects(fetchPinnedBytes('https://example.invalid','fixture',{fetcher:async()=>{calls++;return new Response('',{status:503})},sleep:async()=>{}}),/HTTP 503/);assert.equal(calls,4);
calls=0;await assert.rejects(fetchPinnedBytes('https://example.invalid','fixture',{fetcher:async()=>{calls++;return new Response('',{status:404})},sleep:async()=>{}}),/HTTP 404/);assert.equal(calls,1);
console.log('Pinned source retry fixtures: 3/3 PASS');
