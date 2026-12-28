import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chernarus as t} from '../src/lib/terrain-engine.mjs';
if(process.env.ADH_RETAINED_TERRAIN){process.argv[2]=process.env.ADH_RETAINED_TERRAIN;await import('./restore-retained-terrain.mjs');process.exit(0);}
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
   if(process.env.ADH_ACCEPTED_LIVONIA){
    const accepted=await readFile(process.env.ADH_ACCEPTED_LIVONIA);
    if(source.bytes!==91780139||accepted.length!==20846240||createHash('sha256').update(accepted).digest('hex')!=='394a3138689d5dc1d2316639d43b68fd8c777cc4ed5225cb85f39afb7bd54c16')throw Error('Accepted Livonia baseline mismatch');
    const {data,info}=await sharp(accepted,{failOn:'warning'}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
    if(info.width!==3072||info.height!==3072||info.channels!==4||createHash('sha256').update(data).digest('hex')!=='6e77179c669563dd0d75b9c237ca10477af6d91b641c5c1c00cb410716c98a9c')throw Error('Accepted Livonia decoded pixel mismatch');
    png=accepted;
    console.log('Livonia accepted delivery PNG restored and decoded pixels verified');
   }else{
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
   }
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


 // Phase 7C.2B: optimize only the already accepted delivery PNGs.
 // Never alter source PNGs, dimensions, or world calibration.
 const {createRequire:makeRequire}=await import('node:module');
 const {rm:remove,rename:move}=await import('node:fs/promises');
 const requireSharp=makeRequire(makeRequire(import.meta.url).resolve('astro/package.json'));
 const sharpOpt=requireSharp('sharp');
 sharpOpt.cache(false);
 sharpOpt.concurrency(1);
 const optimization=[];
 const pixelLimit=64*1024*1024;
 const digest=b=>createHash('sha256').update(b).digest('hex');
 const decoded=async b=>{
  const {data,info}=await sharpOpt(b,{limitInputPixels:pixelLimit,failOn:'warning'}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  return {width:info.width,height:info.height,channels:info.channels,hash:digest(data)};
 };
 for(const [id,file] of [['chernarusplus','official-1.23.png'],['enoch','official-ce.png'],['sakhal','official-ce.png'],['nasdara','official-ce.png']]){
  const folder=new URL('../public/terrain/'+id+'/',import.meta.url);
  const webp=file.replace(/\.png$/,'.webp');
  const output=new URL(webp,folder),temp=new URL(webp+'.tmp',folder);
  let original;
  try{
   await remove(output,{force:true});await remove(temp,{force:true});
   original=await readFile(new URL(file,folder));
   const width=original.readUInt32BE(16),height=original.readUInt32BE(20);
   const entry={id,source:file,width,height,sourceBytes:original.length,sourceSha256:digest(original)};
   if(width>16383||height>16383||width*height>pixelLimit){
    optimization.push({...entry,status:'png',reason:'Safe WebP dimension or memory limit'});continue;
   }
   const candidate=await sharpOpt(original,{limitInputPixels:pixelLimit,failOn:'warning'}).toColourspace('srgb').webp({lossless:true,effort:6}).toBuffer();
   if(candidate.length>=original.length){optimization.push({...entry,status:'png',reason:'WebP not smaller'});continue;}
   const before=await decoded(original),after=await decoded(candidate);
   if(before.width!==width||before.height!==height||before.width!==after.width||before.height!==after.height||before.channels!==after.channels||before.hash!==after.hash)throw Error('Decoded RGBA pixel comparison failed');
   await writeFile(temp,candidate);await move(temp,output);
   optimization.push({...entry,status:'verified',file:webp,bytes:candidate.length,sha256:digest(candidate),pixelSha256:before.hash,savingsPercent:Number((100*(1-candidate.length/original.length)).toFixed(2))});
  }catch(error){
   await remove(temp,{force:true});await remove(output,{force:true});
   optimization.push({id,source:file,status:original?'png':'unavailable',sourceBytes:original?.length,reason:String(error.message)});
  }
 }
 await writeFile(new URL('../public/terrain/optimization-report.json',import.meta.url),JSON.stringify({version:1,terrains:optimization},null,2)+'\n');
 console.log('Terrain optimization: '+JSON.stringify(optimization));
