import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const p of ['src/pages/index.astro','src/pages/tools/index.astro','src/pages/resources/index.astro']) assert.match(read(p), /<nav[^>]*>[\s\S]*?Developer Tools<\/a>/);
const tools=read('src/pages/tools/index.astro');
assert.ok(tools.includes("u.id==='composition-manager'&&u.status!=='planned'"));
assert.ok(tools.includes("/tools/mapping-files/"));
assert.ok(read('src/pages/index.astro').includes("path:'tools/mapping-files/'"));
console.log('Integration source checks passed');
