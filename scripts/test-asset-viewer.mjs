import assert from 'node:assert/strict';
import {approvedPreview} from '../src/lib/asset-viewer.mjs';
const candidate={imageCandidate:'https://samsobjectfinder.com/images/apple.jpg',provenance:'provider-reuse-statement; contributor clearance pending'};
assert.equal(approvedPreview(candidate),null);
const approved={...candidate,provenance:'approved-for-display'};
assert.equal(approvedPreview(approved),approved.imageCandidate);
for(const imageCandidate of ['https://example.com/images/apple.jpg','https://samsobjectfinder.com/images/apple.svg','https://samsobjectfinder.com/images/apple.jpg?track=1','javascript:alert(1)'])assert.equal(approvedPreview({...approved,imageCandidate}),null);
console.log('Asset viewer: 6 permission and URL assertions passed');
