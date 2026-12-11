import {readFile,writeFile,mkdir,appendFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {chernarus} from '../src/lib/terrain-engine.mjs';
const terrains=[['chernarusplus','official-1.23.png'],['enoch','official-ce.png'],['sakhal','official-ce.png'],['nasdara','official-ce.png']];
const hash=b=>createHash('sha256').update(b).digest('hex');
export function verifyMetadata(png,webp,entry){
 if(!png||png.length<33||!png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||png.toString('ascii',12,16)!=='IHDR')throw Error('Invalid PNG');
 const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
 if(width!==height||width<256||width>16384)throw Error('Invalid dimensions');
 if(entry?.status==='verified'){
  if(entry.width!==width||entry.height!==height||entry.sourceBytes!==png.length||entry.sourceSha256!==hash(png))throw Error('PNG manifest mismatch');
  if(!webp||webp.length<12||webp.toString('ascii',0,4)!=='RIFF'||webp.toString('ascii',8,12)!=='WEBP'||webp.length>=png.length||entry.bytes!==webp.length||entry.sha256!==hash(webp))throw Error('WebP manifest mismatch');
  if(!/^[a-f0-9]{64}$/.test(entry.pixelSha256))throw Error('Missing decoded pixel hash');
 }else if(entry?.status!=='png'||webp)throw Error('Invalid fallback state');
 return {width,height,pngBytes:png.length,webpBytes:webp?.length??null,status:entry.status==='verified'?'verified':'fallback'};
}
async function optional(path){try{return await readFile(path);}catch(e){if(e.code==='ENOENT')return null;throw e;}}
async function main(){
 const dir='maintenance-report';await mkdir(dir,{recursive:true});
 const report={schemaVersion:1,commit:process.env.GITHUB_SHA??null,generatedAt:new Date().toISOString(),status:'failed',terrains:[],issues:[]};
 try{
 const require=createRequire(import.meta.url),sharp=createRequire(require.resolve('astro/package.json'))('sharp');
 sharp.cache(false);sharp.concurrency(1);
 const root='public/terrain/',acq=JSON.parse(await readFile(root+'acquisition-report.json','utf8')),opt=JSON.parse(await readFile(root+'optimization-report.json','utf8'));
 if(opt.version!==1||opt.terrains.length!==4||new Set(opt.terrains.map(x=>x.id)).size!==4||acq.length!==3||new Set(acq.map(x=>x.id)).size!==3)throw Error('Incomplete terrain reports');
 for(const [id,file] of terrains){
 const result={id,status:'failed'};
 try{
 const png=await optional(root+id+'/'+file),webp=await optional(root+id+'/'+file.replace(/\.png$/,'.webp')),entry=opt.terrains.find(x=>x.id===id);
 if(!entry||entry.source!==file)throw Error('Missing optimization entry');
 if(entry.status==='verified'&&entry.file!==file.replace(/\.png$/,'.webp'))throw Error('Incorrect optimized filename');
 const meta=verifyMetadata(png,webp,entry);
 if(id==='chernarusplus'){
 if(png.length!==6349393||meta.width!==chernarus.imageWidth||meta.height!==chernarus.imageHeight||createHash('sha1').update('blob '+png.length+'\0').update(png).digest('hex')!==chernarus.imageBlob)throw Error('Pinned Chernarus source mismatch');
 }else{
 const a=acq.find(x=>x.id===id);
 if(!a||a.status!=='verified'||a.width!==meta.width||a.height!==meta.height||a.bytes!==png.length||a.sha256!==hash(png))throw Error('Terrain acquisition mismatch');
 }
 const decoded=async b=>{const {data,info}=await sharp(b,{limitInputPixels:64*1024*1024,failOn:'warning'}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});return {hash:hash(data),width:info.width,height:info.height,channels:info.channels};};
 const before=await decoded(png);
 if(before.width!==meta.width||before.height!==meta.height||before.channels!==4)throw Error('Decoded PNG dimensions mismatch');
 if(webp){const after=await decoded(webp);if(JSON.stringify(before)!==JSON.stringify(after)||before.hash!==entry.pixelSha256)throw Error('Decoded pixel integrity mismatch');}
 Object.assign(result,meta,{pixelSha256:before.hash});
 if(meta.status==='fallback')report.issues.push({severity:'warning',id,reason:'PNG fallback active: '+entry.reason});
 }catch(e){result.reason=e.message;report.issues.push({severity:'error',id,reason:e.message});}
 report.terrains.push(result);
 }
 report.status=report.issues.some(x=>x.severity==='error')?'failed':report.issues.length?'warning':'passed';
 }catch(e){report.issues.push({severity:'error',reason:e.message});}
 await writeFile(dir+'/terrain-maintenance.json',JSON.stringify(report,null,2)+'\n');
 const md=['## Terrain resource integrity','','Status: **'+report.status+'**','',...report.terrains.map(t=>'- '+t.id+': '+t.status+'; PNG '+(t.pngBytes??0)+' bytes; WebP '+(t.webpBytes??0)+' bytes'),'',...report.issues.map(i=>'- '+String(i.id??'global')+': '+String(i.reason).replace(/[\r\n<>]/g,' ')),'','Read-only report; no repository asset replacements.',''].join('\n');
 await writeFile(dir+'/terrain-maintenance.md',md);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md);console.log(md);if(report.status==='failed')process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
