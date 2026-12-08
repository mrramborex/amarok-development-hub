import {decodeDze} from './dze-decoder.mjs';
import {inspectMapping} from './mapping-file-validator.mjs';
// Explicitly lossy, one-way placements-only export. No flag semantics inferred.
export function planConversion(bytes){
 const d=decodeDze(bytes);if(d.status!=='decoded-observed-v8')return d;
 const Objects=[],unresolved=[];let modelFallbacks=0;
 for(const p of d.placements){const name=p.classname.trim();if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)){unresolved.push({index:p.index,classname:p.classname,model:p.model,reason:'No verified classname; model fallback is not automatic.'});continue;}Objects.push({name,pos:p.pos,ypr:p.ypr,scale:p.scale});}
 const output=JSON.stringify({Objects},null,2)+'\n',validation=inspectMapping(output,d.terrain.toLowerCase());
 return {status:unresolved.length||validation.errors?'conversion-blocked':'conversion-ready',terrain:d.terrain,version:d.version,originalPlacements:d.placementCount,converted:Objects.length,excludedDeletions:d.deletionCount,unresolved,validation:{errors:validation.errors,warnings:validation.warnings,diagnostics:validation.diagnostics},losses:['All terrain deletion records excluded.','Editor display names, model paths, flags, creator metadata and camera metadata are not transferred.','CE persistency and custom strings are not inferred.','Object Spawner compatibility and in-game rotation/scale behavior require testing.'],output:unresolved.length||validation.errors?null:output};
}
