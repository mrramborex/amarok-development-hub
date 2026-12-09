import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const astroRequire=createRequire(require.resolve('astro/package.json'));
const sharp=astroRequire('sharp');
const dir=new URL('../public/branding/',import.meta.url);
const source=await readFile(new URL('amarok-development.png',dir));
const hash=createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex');
assert.equal(hash,'7fd162a876587753b2e42ac9a53b9b990db6e592','Approved logo source must remain unchanged');
const meta=await sharp(source).metadata();
assert.equal(meta.width,1402);assert.equal(meta.height,1122);assert.ok(meta.hasAlpha);
const header=await sharp(source).resize(256,205,{fit:'inside',withoutEnlargement:true}).webp({quality:90,alphaQuality:100,effort:6}).toBuffer();
const favicon=await sharp(source).resize(64,64,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png({compressionLevel:9,palette:true,quality:95}).toBuffer();
for(const [name,bytes,width,height,format,limit] of [['amarok-header.webp',header,256,205,'webp',50000],['amarok-favicon.png',favicon,64,64,'png',20000]]){
 const m=await sharp(bytes).metadata();assert.equal(m.width,width);assert.equal(m.height,height);assert.equal(m.format,format);assert.ok(m.hasAlpha,name+' transparency');assert.ok(bytes.length<=limit,name+' byte budget');
 const {data}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.ok(data.some((v,i)=>i%4===3&&v===0),name+' transparent pixels');
 const temp=new URL(name+'.tmp',dir);await writeFile(temp,bytes);await rename(temp,new URL(name,dir));
 console.log('Branding derivative '+name+': '+width+'x'+height+', '+bytes.length+' bytes; '+(100*(1-bytes.length/source.length)).toFixed(2)+'% smaller than master');
}
