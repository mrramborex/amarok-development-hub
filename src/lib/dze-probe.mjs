// Independent bounded header inspection based on public format observations.
// No deletion counts are inferred from a header or partially decoded file.
const marker='EditorBinned',max=5*1024*1024;
export function probeDze(bytes){
 if(!(bytes instanceof Uint8Array))throw Error('Expected a byte array.');
 if(bytes.length>max)return {status:'blocked',reason:'File exceeds 5 MiB research limit.'};
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length>=16&&view.getUint32(0,true)===12&&String.fromCharCode(...bytes.subarray(4,16))===marker){
  if(bytes.length<20)return {status:'blocked',format:'binary-dze',reason:'Truncated version header.'};
  const version=view.getUint32(16,true);
  if(version!==8)return {status:'unsupported',format:'binary-dze',version,reason:'Version not verified.'};
  if(bytes.length<24)return {status:'blocked',format:'binary-dze',version,reason:'Truncated terrain length.'};
  const length=view.getUint32(20,true);
  if(length<1||length>256||length>bytes.length-24)return {status:'blocked',format:'binary-dze',version,reason:'Invalid terrain length.'};
  let terrain;try{terrain=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(24,24+length));}catch{return {status:'blocked',format:'binary-dze',version,reason:'Invalid terrain encoding.'};}
  if(!/^[A-Za-z0-9_.-]+$/.test(terrain))return {status:'blocked',format:'binary-dze',version,reason:'Unrecognized terrain identifier.'};
  return {status:'header-only',format:'binary-dze',version,terrain,reason:'Record layout not verified; deletion count unknown.'};
 }
 let prefix;try{prefix=new TextDecoder().decode(bytes.subarray(0,256)).trimStart();}catch{prefix='';}
 if(prefix.startsWith('{'))return {status:'unsupported',format:'json-candidate',reason:'Text JSON candidate; schema not verified by binary probe.'};
 return {status:'unsupported',format:'unknown',reason:'No recognized DZE header.'};
}
