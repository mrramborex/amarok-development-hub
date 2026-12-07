import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chernarus as t} from '../src/lib/terrain-engine.mjs';
const dir=new URL('../public/terrain/chernarusplus/',import.meta.url);
const dest=new URL('official-1.23.png',dir);
const verify=b=>b.length===6349393&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.readUInt32BE(16)===t.imageWidth&&b.readUInt32BE(20)===t.imageHeight&&createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')===t.imageBlob;
let bytes;try{bytes=await readFile(dest);}catch{}
if(!bytes||!verify(bytes)){
 const url='https://raw.githubusercontent.com/BohemiaInteractive/DayZ-Central-Economy/'+t.imageCommit+'/'+t.imagePath;
 const res=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!res.ok)throw Error('Official terrain download HTTP '+res.status);
 bytes=Buffer.from(await res.arrayBuffer());if(!verify(bytes))throw Error('Terrain integrity or dimensions mismatch');
 await mkdir(dir,{recursive:true});await writeFile(dest,bytes);
}
console.log('Verified official ChernarusPlus image: 2048x2048, CE 1.23, '+t.imageBlob);

 // Additional official CE Tool backgrounds pinned to a fixed upstream revision.
 const commit='69c98ce6d86f05aa1c19484007e450b0a4718957';
 for(const [id,folder] of [['enoch','Enoch'],['sakhal','Sakhal'],['nasdara','Nasdara']]){
   const targetDir=new URL('../public/terrain/'+id+'/',import.meta.url);
   const target=new URL('official-ce.png',targetDir);
   const upstream='https://raw.githubusercontent.com/BohemiaInteractive/DayZ-Central-Economy/'+commit+'/CETool/'+folder+'/map.png';
   try{
     const res=await fetch(upstream,{signal:AbortSignal.timeout(60000)});
     if(!res.ok)throw Error('HTTP '+res.status);
     const b=Buffer.from(await res.arrayBuffer());
     if(b.length<33||b.length>64*1024*1024||!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||b.toString('ascii',12,16)!=='IHDR')throw Error('Invalid PNG');
     const w=b.readUInt32BE(16),h=b.readUInt32BE(20);
     if(w!==h||w<256||w>16384)throw Error('Unexpected dimensions '+w+'x'+h);
     await mkdir(targetDir,{recursive:true});await writeFile(target,b);
     console.log('Official terrain '+id+': '+w+'x'+h+'; SHA256 '+createHash('sha256').update(b).digest('hex'));
   }catch(e){console.warn('Official terrain unavailable: '+id+' — '+e.message);const {rm}=await import('node:fs/promises');await rm(target,{force:true});}
 }
