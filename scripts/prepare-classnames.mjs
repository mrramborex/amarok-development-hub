import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {checkClassname} from '../src/lib/classname-registry.mjs';
const revision='69c98ce6d86f05aa1c19484007e450b0a4718957';
const manifest=[["chernarusplus","types.xml",1061322,"9cf6703cf8b4e0f730d73395a0f8834f7948d0d9"],["enoch","types.xml",1046757,"1faa7a017aef2a6ea110d6d527034a8816ba3a5e"],["sakhal","types.xml",1068354,"87535b31840ed7c85eeea27fb51480d64d881566"],["nasdara","types.xml",1075618,"e203f6c0305fae1307c7f2ee54ec20ce833d2c03"],["chernarusplus","mapgroupproto.xml",1232154,"7410da1251b5d28f598e328b9addc16a5d527f21"],["enoch","mapgroupproto.xml",1276270,"343237f47434f80551ef165700981380be7e783d"],["sakhal","mapgroupproto.xml",1495696,"e04317cb01cd936ac9c4ebb6f9a63e192d83e633"],["nasdara","mapgroupproto.xml",1896475,"f0bac8a3c346fff980cefdf7fbc903920e6b0498"]];
const report=[],records=[];
for(const [terrain,file,size,sha] of manifest){
 const path='dayzOffline.'+terrain+'/'+(file==='types.xml'?'db/':'')+file;
 const sourceId=terrain+':'+file;
 try{
  const res=await fetch('https://raw.githubusercontent.com/BohemiaInteractive/DayZ-Central-Economy/'+revision+'/'+path,{signal:AbortSignal.timeout(60000)});
  if(!res.ok)throw Error('HTTP '+res.status);
  const bytes=Buffer.from(await res.arrayBuffer());
  if(bytes.length!==size||createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==sha)throw Error('Pinned source integrity mismatch');
  const xml=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/<!--[\s\S]*?-->/g,'');
  if(/<!DOCTYPE\b|<!ENTITY\b/i.test(xml))throw Error('Unsupported declaration');
  const tag=file==='types.xml'?'type':'group',root=file==='types.xml'?'types':'prototype';
  if(!new RegExp('<'+root+'(?:\\s[^>]*|)>').test(xml))throw Error('Unexpected source root');
  const pattern=new RegExp('<'+tag+'\\s+([^>]*?)>','g');
  const local=[],skipped=[];
  for(const match of xml.matchAll(pattern)){
   const attr=match[1].match(/(?:^|\s)name\s*=\s*["']([^"']*)["']/);
   if(!attr||checkClassname(attr[1])){skipped.push(attr?.[1]??'(missing name)');continue;}
   local.push({name:attr[1],sourceId,kind:file==='types.xml'?'economy':'map-group',category:file==='types.xml'?'Economy':'Map group'});
  }
  if(!local.length)throw Error('No supported entries extracted');
  records.push(...local);
  report.push({sourceId,terrain,file,path,status:'verified',sha,bytes:size,count:local.length,unique:new Set(local.map(r=>r.name)).size,skipped:skipped.length,skippedExamples:skipped.slice(0,10)});
  console.log('Classname source '+sourceId+' verified: '+local.length+' records, '+skipped.length+' skipped');
 }catch(e){report.push({sourceId,terrain,file,path,status:'unavailable',reason:String(e.message)});console.warn('Classname source '+sourceId+' unavailable: '+e.message);}
}
const out=new URL('../public/classnames/',import.meta.url);await mkdir(out,{recursive:true});
await writeFile(new URL('vanilla.json',out),JSON.stringify({revision,coverage:'Official economy types and map-group prototypes only; not complete game config inventory',records,report})+'\n');
console.log('Classname acquisition: '+report.filter(r=>r.status==='verified').length+'/'+manifest.length+' sources; '+records.length+' records; '+new Set(records.map(r=>r.name)).size+' distinct exact names');
