import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]||'retained-terrain');
const dest=resolve('public/terrain');
const entries=[["chernarusplus","official-1.23.png","803d15eb0204c3d0db66fee8342a7d5e12e302139d429c2e72cefa31ca5ef067","e15bf0eb79d339bd7207fe092b4cf6a6633b2246d86ebd929d781baf3e7a076f"],["enoch","official-ce.png","394a3138689d5dc1d2316639d43b68fd8c777cc4ed5225cb85f39afb7bd54c16","2b4578c07b8e76f8465413bbfc3eded9130b29fc0c991da3be9116913223c6bb"],["sakhal","official-ce.png","8aa36ce362a91ba096656ad0f6c0749aaa5955ff19961643b839fac77bb40918","55ad9d69b9e5ac24a658742b6e1b928aa06dd07ba694e18db573df7334bcc78f"],["nasdara","official-ce.png","47d5e08601a6510a3cd936e7160e4180fcb7fbef72ddd5fd9347051034ae5929","9a0be5134593f4c625ede2eea19be80c2773bb6ef264383a65d6f3646b78ea38"]];
const hash=b=>createHash('sha256').update(b).digest('hex');
const sharp=createRequire(createRequire(import.meta.url).resolve('astro/package.json'))('sharp');
const pixels=async b=>{const {data,info}=await sharp(b,{failOn:'warning'}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});return {width:info.width,height:info.height,channels:info.channels,hash:hash(data)}};
const acq=JSON.parse(await readFile(resolve(root,'acquisition-report.json'),'utf8'));
const opt=JSON.parse(await readFile(resolve(root,'optimization-report.json'),'utf8'));
if(opt.version!==1||opt.terrains.length!==4||acq.length!==3)throw Error('Invalid retained reports');
const files=[];
for(const [id,f,ph,wh] of entries){
 const wf=f.replace('.png','.webp'), png=await readFile(resolve(root,id,f)),webp=await readFile(resolve(root,id,wf));
 const a=opt.terrains.find(x=>x.id===id),r=acq.find(x=>x.id===id);
 if(hash(png)!==ph||hash(webp)!==wh||a?.status!=='verified'||a.sourceSha256!==ph||a.sha256!==wh||a.sourceBytes!==png.length||a.bytes!==webp.length||webp.length>=png.length)throw Error('Retained terrain mismatch '+id);
 const x=await pixels(png),y=await pixels(webp);
 if(JSON.stringify(x)!==JSON.stringify(y)||x.hash!==a.pixelSha256||x.width!==a.width||x.height!==a.height||x.channels!==4)throw Error('Retained pixel mismatch '+id);
 if(id!=='chernarusplus'&&(r?.status!=='verified'||r.sha256!==ph||r.bytes!==png.length||r.revision!=='69c98ce6d86f05aa1c19484007e450b0a4718957'))throw Error('Retained acquisition mismatch '+id);
 files.push([id+'/'+f,png],[id+'/'+wf,webp]);
}
for(const [f,b] of files){await mkdir(resolve(dest,f,'..'),{recursive:true});await writeFile(resolve(dest,f),b)}
for(const [f,v] of [['acquisition-report.json',acq],['optimization-report.json',opt]])await writeFile(resolve(dest,f),JSON.stringify(v,null,2)+'\n');
console.log('All four retained terrain PNG/WebP pairs verified against pinned hashes and decoded pixels');
