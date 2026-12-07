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

const revision='69c98ce6d86f05aa1c19484007e450b0a4718957';
const report=[];
for(const [id,folder,size] of [['enoch','Enoch',12800],['sakhal','Sakhal',15360],['nasdara','Nasdara',16384]]){
 const out=new URL('../public/terrain/'+id+'/',import.meta.url);
 const dest=new URL('official-ce.png',out);
 try {
  const limit=(id==='enoch'?128:64)*1024*1024;
  const path='CETool/'+folder+'/';
  const base='https://raw.githubusercontent.com/BohemiaInteractive/DayZ-Central-Economy/'+revision+'/'+path;
  const fetchBytes=async url=>{const res=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!res.ok)throw Error('HTTP '+res.status);return Buffer.from(await res.arrayBuffer());};
  const xml=(await fetchBytes(base+id+'.xml')).toString('utf8');
  if(!xml.includes('<world size="'+size+'"/>')||!xml.includes('file="map.png"'))throw Error('official calibration metadata mismatch');
  let png=await fetchBytes(base+'map.png');
  const pointer=png.length<1024?png.toString('utf8').match(/^version https:\/\/git-lfs\.github\.com\/spec\/v1\r?\noid sha256:([a-f0-9]{64})\r?\nsize (\d+)/):null;
  if(pointer){
   console.log(id+' Git LFS pointer detected');
   const expectedSize=Number(pointer[2]);
   if(expectedSize<33||expectedSize>limit)throw Error('LFS size outside allowed range');
   png=await fetchBytes('https://media.githubusercontent.com/media/BohemiaInteractive/DayZ-Central-Economy/'+revision+'/'+path+'map.png');
   if(png.length!==expectedSize||createHash('sha256').update(png).digest('hex')!==pointer[1])throw Error('LFS integrity mismatch');
  }
  if(png.length<33||png.length>limit||!png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||png.toString('ascii',12,16)!=='IHDR')throw Error('invalid PNG: '+png.length+' bytes; header '+png.subarray(0,16).toString('hex'));
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20);
  if(w!==h||w<256||w>16384)throw Error('invalid map dimensions');
  const source={width:w,height:h,bytes:png.length,sha256:createHash('sha256').update(png).digest('hex')};
  if(id==='enoch'){
   // Astro's default image service uses sharp; resolve it from Astro's own dependency tree.
   const {createRequire}=await import('node:module');
   const require=createRequire(import.meta.url);
   const astroRequire=createRequire(require.resolve('astro/package.json'));
   const sharp=astroRequire('sharp');
   const original=png;
   const edges=[...new Set([4096,3072,2048,1536,1024].map(edge=>Math.min(w,edge)))];
   let accepted;
   for(const edge of edges){
    const {data,info}=await sharp(original,{limitInputPixels:16384*16384,failOn:'warning'})
     .resize(edge,edge,{fit:'inside',withoutEnlargement:true})
     .png({compressionLevel:9}).toBuffer({resolveWithObject:true});
    const valid=data.length>=33&&data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&data.toString('ascii',12,16)==='IHDR'&&data.readUInt32BE(16)===edge&&data.readUInt32BE(20)===edge&&info.width===edge&&info.height===edge;
    console.log(id+' optimization candidate '+edge+'x'+edge+': '+data.length+' bytes; decoded '+info.width+'x'+info.height+'; valid='+valid);
    if(!valid)throw Error('optimized PNG format or dimensions mismatch at '+edge);
    if(data.length<=32*1024*1024){accepted=data;break;}
   }
   if(!accepted)throw Error('all optimized resolutions exceed 32 MiB delivery limit');
   png=accepted;
   console.log(id+' optimized '+source.width+'x'+source.height+' ('+source.bytes+' bytes) to '+png.readUInt32BE(16)+'x'+png.readUInt32BE(20)+' ('+png.length+' bytes)');
  }
  const hash=createHash('sha256').update(png).digest('hex');
  await mkdir(out,{recursive:true});await writeFile(dest,png);
  report.push({id,status:'verified',width:png.readUInt32BE(16),height:png.readUInt32BE(20),bytes:png.length,source,sha256:hash,revision});
  console.log(id+' verified PNG '+png.readUInt32BE(16)+' x '+png.readUInt32BE(20)+'; SHA256 '+hash);
 } catch(error){
  const {rm}=await import('node:fs/promises');
  await rm(dest,{force:true});
  report.push({id,status:'fallback',reason:String(error.message),revision});
  console.warn(id+' imagery unavailable: '+error.message);
 }
}
await writeFile(new URL('../public/terrain/acquisition-report.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log('Terrain acquisition summary: '+report.map(r=>r.id+'='+r.status).join(', '));
