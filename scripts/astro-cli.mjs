import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
const manifest=resolve('node_modules/astro/package.json');
const pkg=JSON.parse(readFileSync(manifest,'utf8'));
const bin=typeof pkg.bin==='string'?pkg.bin:pkg.bin?.astro;
if(typeof bin!=='string'||!bin)throw Error('Astro CLI not declared');
export const astroCli=resolve(dirname(manifest),bin);
const rel=relative(dirname(manifest),astroCli);
if(rel.startsWith('..')||isAbsolute(rel)||!existsSync(astroCli))throw Error('Invalid Astro CLI path');
