import {validateText,browserXML} from './validation.mjs';
export const profiles=[
 {id:'types',filename:'types.xml',root:'types',entry:'type',purpose:'Loot economy item definitions'},
 {id:'events',filename:'events.xml',root:'events',entry:'event',purpose:'Dynamic event definitions'},
 {id:'spawnable',filename:'cfgspawnabletypes.xml',root:'spawnabletypes',entry:'type',purpose:'Cargo and attachment configurations'},
 {id:'positions',filename:'cfgeventspawns.xml',root:'eventposdef',entry:'event',purpose:'Dynamic event spawn positions'},
 {id:'globals',filename:'globals.xml',root:'variables',entry:'var',purpose:'Global economy variables'}
];
export function recognize(root,filename='',selection='auto'){
 const named=profiles.find(p=>p.filename===filename.replace(/^.*[\\/]/,'').toLowerCase());
 const structural=profiles.find(p=>p.root===root);
 const selected=selection==='auto'?(structural||named):profiles.find(p=>p.id===selection);
 return {selected:selected||null,named:named||null,structural:structural||null};
}
export function inspectDocument(doc,filename='',selection='auto'){
 const root=doc.documentElement;
 const r=recognize(root?.localName||'',filename,selection);
 const diagnostics=[];
 const warn=message=>diagnostics.push({severity:'warning',message});
 if(!r.selected)return {status:'unrecognized',profile:null,root:root?.localName||'',count:0,diagnostics:[{severity:'warning',message:'No supported economy profile recognized.'}]};
 if(root?.localName!==r.selected.root||root.namespaceURI){
  return {status:'mismatch',profile:r.selected,root:root?.localName||'',count:0,diagnostics:[{severity:'error',message:'Expected unnamespaced root '+r.selected.root+' for '+r.selected.filename+'.'}]};
 }
 if(r.named&&r.named.id!==r.selected.id)warn('Filename suggests '+r.named.filename+' but the selected structure is '+r.selected.filename+'.');
 const entries=Array.from(root.children).filter(n=>n.localName===r.selected.entry&&!n.namespaceURI);
 const seen=new Set();let duplicates=0,missing=0;
 for(const e of entries){const name=e.getAttribute('name');if(!name||!name.trim()){missing++;continue;}if(seen.has(name))duplicates++;seen.add(name);}
 if(missing)warn(missing+' entries have missing or blank name attributes.');
 if(duplicates)warn(duplicates+' repeated entry names; review their intended use.');
 if(!entries.length)warn('No direct '+r.selected.entry+' entries found; an empty or partial override may be intentional.');
 return {status:diagnostics.length?'review':'recognized',profile:r.selected,root:root.localName,count:entries.length,diagnostics};
}
export function inspectEconomy(text,filename='',selection='auto'){
 const syntax=validateText(text,'xml',browserXML);
 if(syntax.status!=='valid')return {status:'blocked',profile:null,root:'',count:0,diagnostics:syntax.diagnostics};
 return inspectDocument(new DOMParser().parseFromString(text,'application/xml'),filename,selection);
}
