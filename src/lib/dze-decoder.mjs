// Bounded read-only decoder for the observed EditorBinned v8 subset.
// Four real Chernarus files structurally decoded; unsupported fields fail closed.
import {probeDze} from './dze-probe.mjs';
export function decodeDze(bytes){
 const header=probeDze(bytes);if(header.status!=='header-only')return {...header};
 let i=0;const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const need=n=>{if(!Number.isSafeInteger(n)||n<0||n>bytes.length-i)throw Error('Truncated field at byte '+i);};
 const u=()=>{need(4);const x=view.getUint32(i,true);i+=4;return x;};
 const f=()=>{need(4);const x=view.getFloat32(i,true);i+=4;if(!Number.isFinite(x))throw Error('Nonfinite float at byte '+(i-4));return x;};
 const s=(limit=8192,discard=false)=>{const n=u();if(n>limit)throw Error('String exceeds supported length');need(n);const data=bytes.subarray(i,i+n);i+=n;return discard?'':new TextDecoder('utf-8',{fatal:true}).decode(data);};
 const vec=()=>{if(u()!==3)throw Error('Expected vector length 3');return [f(),f(),f()];};
 const zero=label=>{if(u()!==0)throw Error('Unsupported nonzero '+label);};
 const count=label=>{const n=u();if(n>10000)throw Error(label+' count exceeds 10000');return n;};
 try{
 if(s(12)!=='EditorBinned'||u()!==8)throw Error('Unsupported header');const terrain=s(256);vec();s(256,true);if(u()!==1)throw Error('Unsupported metadata layout');s(256,true);u();u();
 const additions=count('Placement'),placements=[];
 for(let k=0;k<additions;k++){const name=s(),classname=s(),pos=vec(),ypr=vec(),scale=f();if(scale<=0)throw Error('Unsupported scale');const flags=Array.from({length:6},u);if(![28,8208].includes(flags[0])||flags[1]!==0||flags[2]!==0||flags.slice(3).some(x=>x>1))throw Error('Unsupported placement flag layout at placement #'+(k+1)+' (words: '+flags.join(', ')+')');const model=s();zero('placement payload');placements.push({index:k,name,classname,pos,ypr,scale,model,flags});}
 const deletionCount=count('Deletion'),deletions=[];for(let k=0;k<deletionCount;k++){const classname=s(),pos=vec();zero('deletion field');const model=s();if(!classname&&!model)throw Error('Deletion lacks both identifiers');deletions.push({index:k,classname,pos,model});}
 zero('trailer');if(i!==bytes.length)throw Error('Unrecognized trailing data');
 return {status:'decoded-observed-v8',version:8,terrain,placementCount:additions,deletionCount,placements,deletions,bytesRead:i,byteLength:bytes.length,limitations:'Observed v8 layout only; not game-side confirmation or support for all Editor saves.'};
 }catch(e){return {status:'blocked',format:'binary-dze',version:8,terrain:header.terrain,reason:e.message,offset:i};}
}
