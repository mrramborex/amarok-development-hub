import {validateText} from './validation.mjs';
export const terrainBounds=Object.freeze({chernarusplus:15360,enoch:12800,sakhal:15360,nasdara:16384});
export const maxRecords=10000;
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const known=new Set(['name','pos','ypr','scale','enableCEPersistency','customString']);
export const sample=JSON.stringify({Objects:[{name:'Land_Mil_Barracks3',pos:[4500,120,6700],ypr:[90,0,0],scale:1},{name:'AMK_Bunker_Entrance',pos:[4510,120,6700],ypr:[0,0,0],scale:1},{name:'Example_Bad_Placement',pos:[-15,120,6700],ypr:[0,0,0],scale:-1}]},null,2);
export function inspectMapping(text,terrain=''){
 const diagnostics=[];let errors=0,warnings=0,count=0,validRecords=0;const records=[];
 const add=(severity,path,message)=>{if(severity==='error')errors++;else warnings++;if(diagnostics.length<500)diagnostics.push({severity,path,message});};
 const finish=()=>({format:'Object Spawner JSON',status:errors?'invalid':warnings?'warnings':'valid',count,validRecords,errors,warnings,omitted:errors+warnings-diagnostics.length,diagnostics,records});
 const syntax=validateText(text,'json');if(syntax.status!=='valid'){for(const d of syntax.diagnostics)add('error',d.line?'Line '+d.line+', column '+d.column:'File',d.message);if(!errors)add('error','File','JSON validation did not complete.');return finish();}
 const data=JSON.parse(text);if(!obj(data)||!Array.isArray(data.Objects)){add('error','File','Expected an Object Spawner JSON object with an Objects array. DZE, XML and other formats are not supported yet.');return finish();}
 count=data.Objects.length;if(count>maxRecords){add('error','Objects','More than 10,000 placements; validation not performed.');return finish();}
 const stack=[{v:data,p:'File',depth:0}];while(stack.length){const {v,p,depth}=stack.pop();if(depth>64){add('error',p,'Nesting exceeds 64 levels; inspection stopped.');return finish();}if(typeof v==='number'&&!Number.isFinite(v))add('error',p,'Number is not finite.');else if(v&&typeof v==='object'){for(const [k,x] of Object.entries(v))stack.push({v:x,p:p+'.'+k.slice(0,80),depth:depth+1});}}
 if(!count)add('warning','Objects','No placements found.');
 for(const k of Object.keys(data))if(k!=='Objects')add('warning','File','Unrecognized root property: '+k.slice(0,100)+'. Original data retained.');
 const bound=Object.hasOwn(terrainBounds,terrain)?terrainBounds[terrain]:0;
 for(let i=0;i<count;i++){
  const r=data.Objects[i],path='Objects['+i+']',before=errors;
  if(!obj(r)){add('error',path,'Expected an object record.');continue;}
  if(typeof r.name!=='string'||!r.name.trim())add('error',path+'.name','Enter a nonempty object name or P3D model path.');
  else if(/\.p3d$/i.test(r.name)){const normalized=r.name.replace(/\\/g,'/').replace(/^\//,'');if(!/^DZ\/(?:plants|plants_bliss|plants_sakhal|rocks|rocks_bliss|rocks_sakhal)\//i.test(normalized))add('warning',path+'.name','P3D directory not recognized by this preview; verify game support.');}
  else if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(r.name))add('warning',path+'.name','Unusual classname format; verify this identifier.');
  if(!vector(r.pos))add('error',path+'.pos','Expected three finite XYZ coordinates.');
  else if(bound&&(r.pos[0]<0||r.pos[0]>bound||r.pos[2]<0||r.pos[2]>bound))add('warning',path+'.pos','X/Z outside selected terrain reference bounds.');
  if(!vector(r.ypr))add('error',path+'.ypr','Expected three finite yaw, pitch and roll values in degrees.');
  if('scale'in r&&(!Number.isFinite(r.scale)||r.scale<=0))add('error',path+'.scale','Scale must be a finite positive number.');
  if('enableCEPersistency'in r&&typeof r.enableCEPersistency!=='boolean')add('error',path+'.enableCEPersistency','Expected a boolean.');
  if('customString'in r&&typeof r.customString!=='string')add('error',path+'.customString','Expected a string.');
  for(const k of Object.keys(r))if(!known.has(k))add('warning',path,'Unrecognized property: '+k.slice(0,100)+'. Original data retained.');
  if(before===errors){validRecords++;records.push({index:i,name:r.name,pos:r.pos,ypr:r.ypr,...('scale'in r?{scale:r.scale}:{})});}
 }
 return finish();
}
