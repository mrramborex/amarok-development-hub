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

import {toolCatalog,relatedTools} from '../src/lib/related-tools.mjs';
const toolIds=Object.keys(toolCatalog);
assert.deepEqual(Object.keys(relatedTools).sort(),toolIds.slice().sort());
for(const id of toolIds){const targets=relatedTools[id];assert.ok(targets.length>=2,id+' related targets');assert.equal(new Set(targets).size,targets.length,id+' duplicate targets');for(const target of targets){assert.ok(toolIds.includes(target)&&target!==id,id+' valid related destination');}assert.ok(read('src/pages/tools/'+id+'.astro').includes('<RelatedTools current="'+id+'" base={base}/>'),id+' related component');}
const related=read('src/components/RelatedTools.astro');assert.match(related,/target="_blank" rel="noopener"/);assert.match(related,/Files are not automatically transferred/);
console.log('Related utility graph and safe new-tab links verified');

for(const path of pages('src/pages')){const source=read(path);assert.match(source,/data-theme="blue"/,path+' Glacier Blue identity');assert.doesNotMatch(source,/ThemeSelector|ThemeBootstrap|adh-theme-v2/,path+' retired theme switcher');}
assert.match(read('src/styles/global.css'),/--accent:#29bddf/);
console.log('Fixed Glacier Blue identity checks passed');

const logoBytes=readFileSync(new URL('../public/branding/amarok-development.png',import.meta.url));
assert.equal(logoBytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a','PNG signature');
assert.equal(logoBytes.readUInt32BE(16),1402,'Logo width');assert.equal(logoBytes.readUInt32BE(20),1122,'Logo height');
assert.equal(logoBytes[25],6,'RGBA logo');
for(const path of pages('src/pages')){const source=read(path);assert.match(source,/<img class="logo"[^>]*\/branding\/amarok-header\.webp/);assert.match(source,/<link rel="icon" type="image\/png"[^>]*\/branding\/amarok-favicon\.png/);assert.doesNotMatch(source,/\/branding\/(?:amarok-field|amarok-ember|amarok-glacier|favicon)\.svg/);}
console.log('Approved PNG branding source checks passed');

assert.ok(readFileSync(new URL('../public/branding/amarok-header.webp',import.meta.url)).length<=50000);
assert.ok(readFileSync(new URL('../public/branding/amarok-favicon.png',import.meta.url)).length<=20000);
