import {validateText,browserXML} from './validation.mjs';
export const fields=[
 {id:'nominal',label:'Nominal',help:'Desired economy count. Raising this may increase availability, but it does not guarantee that many items on the ground.',min:0},
 {id:'min',label:'Minimum',help:'Lower count used in replenishment decisions. Usually no greater than nominal.',min:0},
 {id:'lifetime',label:'Lifetime (seconds)',help:'Item lifetime in seconds. Cleanup also depends on persistence and player interaction.',min:0},
 {id:'restock',label:'Restock (seconds)',help:'Restock timing in seconds. Zero is a valid value.',min:0},
 {id:'quantmin',label:'Minimum quantity (%)',help:'Minimum percentage of applicable item quantity or fill. -1 leaves quantity unspecified.',min:-1,max:100},
 {id:'quantmax',label:'Maximum quantity (%)',help:'Maximum percentage of applicable item quantity or fill. -1 leaves quantity unspecified.',min:-1,max:100}
];
export function checkNumber(id,value){
 const f=fields.find(f=>f.id===id);if(!f)return 'Unsupported field.';
 if(!/^-?\d+$/.test(value)||!Number.isSafeInteger(Number(value)))return 'Enter a whole number.';
 const n=Number(value);if(n<f.min||n>(f.max??2147483647))return 'Allowed range: '+f.min+' to '+(f.max??2147483647)+'.';
 return '';
}
export function entriesOf(doc){return Array.from(doc.documentElement.children).filter(n=>n.localName==='type'&&!n.namespaceURI);}
export function fieldNode(entry,id){
 const nodes=Array.from(entry.children).filter(n=>n.localName===id&&!n.namespaceURI);
 return nodes.length===1&&Array.from(nodes[0].childNodes).every(n=>n.nodeType===3)?nodes[0]:null;
}
export function openTypes(text){
 const report=validateText(text,'xml',browserXML);
 if(report.status!=='valid')throw Error(report.diagnostics.map(d=>d.message).join('; '));
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.documentElement.localName!=='types'||doc.documentElement.namespaceURI)throw Error('Expected the unnamespaced types root. Choose a types.xml file.');
 return doc;
}
export function applyValues(entry,values){
 const pending=[];
 for(const [id,value] of Object.entries(values)){
  const node=fieldNode(entry,id);if(!node)throw Error('Missing or complex field '+id+' cannot be edited in this version.');
  if(node.textContent.trim()===value)continue;
  const error=checkNumber(id,value);if(error)throw Error(id+': '+error);
  pending.push([node,value]);
 }
 for(const [node,value] of pending)node.textContent=value;
 return pending.length;
}
export function reviewEntry(entry){
 const warnings=[];
 const value=id=>{const n=fieldNode(entry,id);return n&&/^-?\d+$/.test(n.textContent.trim())?Number(n.textContent.trim()):null;};
 for(const f of fields){const n=fieldNode(entry,f.id);if(n){const err=checkNumber(f.id,n.textContent.trim());if(err)warnings.push(f.label+': '+err);}}
 const nom=value('nominal'),min=value('min'),qmin=value('quantmin'),qmax=value('quantmax');
 if(nom!==null&&min!==null&&min>nom)warnings.push('Minimum exceeds nominal. Review replenishment settings.');
 if(qmin!==null&&qmax!==null&&qmin>=0&&qmax>=0&&qmin>qmax)warnings.push('Minimum quantity exceeds maximum quantity.');
 if(qmin!==null&&qmax!==null&&(qmin===-1)!==(qmax===-1))warnings.push('Only one quantity boundary is -1. Verify the intended behavior.');
 return warnings;
}
export function serializeTypes(doc){return new XMLSerializer().serializeToString(doc);}
