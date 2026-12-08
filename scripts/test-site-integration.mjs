import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const p of ['src/pages/index.astro','src/pages/tools/index.astro','src/pages/resources/index.astro']) assert.match(read(p), /<nav[^>]*>[\s\S]*?Developer Tools<\/a>/);
const tools=read('src/pages/tools/index.astro');
assert.ok(tools.includes("u.id==='composition-manager'&&u.status!=='planned'"));
assert.ok(tools.includes("/tools/mapping-files/"));
assert.ok(read('src/pages/index.astro').includes("path:'tools/mapping-files/'"));
console.log('Integration source checks passed');

import {readdirSync} from 'node:fs';
import {join} from 'node:path';
function pages(dir){return readdirSync(new URL('../'+dir+'/',import.meta.url),{withFileTypes:true}).flatMap(e=>e.isDirectory()?pages(join(dir,e.name)):e.name.endsWith('.astro')?[join(dir,e.name)]:[]);}
for(const path of pages('src/pages')){const source=read(path);const nav=source.match(/<nav class="main-nav"[\s\S]*?<\/nav>/)?.[0];assert.ok(nav,path+' main navigation');assert.equal((nav.match(/Developer Tools<\/a>/g)||[]).length,1,path+' one tools entry');assert.ok(nav.includes("base+'/tools/'"),path+' tools target');assert.ok(!source.includes('>Planned developer tools</a>'),path+' stale footer');}
console.log('All page templates: navigation and footer integration checks passed');
