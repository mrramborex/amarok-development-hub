import assert from 'node:assert/strict';
import {normalizeAssets,coverage} from '../src/lib/asset-catalog.mjs';
const meta={apiVersion:'v1',schemaVersion:1,objectCount:3};
const rows=[{id:'dzobj_a',objectName:'Apple',modelType:'Config',imageUrl:'https://samsobjectfinder.com/images/apple.jpg'},{id:'dzobj_b',objectName:'wall.p3d',modelType:'Raw P3D'},{id:'dzobj_c',objectName:'Other',modelType:'Config',imageUrl:'https://example.com/images/other.jpg'}];
const n=normalizeAssets(meta,rows);assert.equal(n.records.length,3);assert.equal(n.records[1].kind,'raw-model');assert.equal(n.records[2].imageCandidate,null);assert.equal(n.rejectedImages,1);assert.equal(coverage(n.records,[{name:'Apple'}]).uniqueImageMatches,1);assert.equal(coverage(n.records,[{name:'Apple'}]).additionalConfigCandidates,1);assert.throws(()=>normalizeAssets(meta,rows.slice(1)));assert.throws(()=>normalizeAssets(meta,[rows[0],rows[0],rows[2]]));console.log('Asset catalog: 8 assertions passed');
