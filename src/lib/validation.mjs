import {resultLabel} from './result-icons.mjs';
const MAX_BYTES=5*1024*1024;
export function location(text,index){
 const prefix=text.slice(0,index), lines=prefix.split(/\r\n|\r|\n/);
 return {line:lines.length,column:lines[lines.length-1].length+1};
}
export function validateJSON(text){
 const diagnostics=[];
 try{JSON.parse(text);}catch(e){
  const message=String(e.message||e),position=message.match(/(?:position|at position)\s+(\d+)/i),lc=message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  diagnostics.push({severity:'error',message,...(position?location(text,Number(position[1])):lc?{line:Number(lc[1]),column:Number(lc[2])}:{})});return diagnostics;
 }
 // JSON.parse establishes grammar first. Scan lexical tokens with a stack of object scopes.
 const tokens=/"(?:\\[\s\S]|[^"\\])*"|[{}\[\]:,]|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g;
 const stack=[];let token,duplicates=0;
 while((token=tokens.exec(text))){
  const t=token[0],scope=stack[stack.length-1];
  if(t==='{'){stack.push({kind:'object',keys:new Set(),expectKey:true});continue;}
  if(t==='['){stack.push({kind:'array'});continue;}
  if(t==='}'||t===']'){stack.pop();continue;}
  if(!scope||scope.kind!=='object')continue;
  if(t===','){scope.expectKey=true;continue;}
  if(t.startsWith('"')&&scope.expectKey){
   const key=JSON.parse(t);if(scope.keys.has(key)){duplicates++;if(duplicates<=100)diagnostics.push({severity:'warning',message:'Duplicate JSON property '+JSON.stringify(key.slice(0,200)),...location(text,token.index)});}
   scope.keys.add(key);scope.expectKey=false;
  }
 }
 if(duplicates>100)diagnostics.push({severity:'warning',message:(duplicates-100)+' additional duplicate properties omitted.'});
 return diagnostics;
}
export function validateText(text,format,parseXML){
 if(typeof text!=='string')return {format,status:'blocked',diagnostics:[{severity:'error',message:'Expected text input.'}]};
 if(new TextEncoder().encode(text).length>MAX_BYTES)return {format,status:'blocked',diagnostics:[{severity:'error',message:'Input exceeds 5 MiB.'}]};
 if(!text.trim())return {format,status:'blocked',diagnostics:[{severity:'error',message:'No content to validate.'}]};
 const selected=format==='auto'?(text.trimStart().startsWith('<')?'xml':'json'):format;
 let diagnostics=[];
 if(selected==='json')diagnostics=validateJSON(text);
 else if(selected==='xml'){
  if(/<!DOCTYPE\b|<!ENTITY\b/i.test(text))return {format:selected,status:'blocked',diagnostics:[{severity:'error',message:'DTD/entity declarations are not supported by this validator. No XML parsing performed.'}]};
  if(typeof parseXML!=='function')return {format:selected,status:'blocked',diagnostics:[{severity:'error',message:'XML parser unavailable.'}]};
  try{diagnostics=parseXML(text);}catch{diagnostics=[{severity:'error',message:'XML parser failed.'}];}
 }else return {format:selected,status:'blocked',diagnostics:[{severity:'error',message:'Select XML or JSON to validate.'}]};
 return {format:selected,status:diagnostics.some(d=>d.severity==='error')?'invalid':diagnostics.length?'warnings':'valid',diagnostics};
}
export function xmlParserErrors(doc){
 const root=doc.documentElement;
 if(!root)return [{severity:'error',message:'XML document has no root element.'}];
 // Browser error documents differ: Chromium/WebKit may use XHTML or
 // unnamespaced parsererror nodes; Gecko uses its own namespace.
 const error=Array.from(doc.getElementsByTagName('*')).find(n=>String(n.localName||n.nodeName).toLowerCase()==='parsererror');
 if(!error)return [];
 const message=(error.textContent||'XML parsing error').trim().slice(0,2000),match=message.match(/line(?: number)?\s*[: ]\s*(\d+)[\s,:]*?(?:at\s+)?column\s*[: ]\s*(\d+)/i);
 return [{severity:'error',message,...(match?{line:Number(match[1]),column:Number(match[2])}:{})}];
}
export function browserXML(text){
 const parser=new DOMParser();
 // Fail closed if this browser does not expose malformed XML diagnostics.
 const probe=xmlParserErrors(parser.parseFromString('<amarok><unclosed></amarok>','application/xml'));
 if(!probe.length)throw Error('XML parser diagnostics unavailable');
 return xmlParserErrors(parser.parseFromString(text,'application/xml'));
}
export function renderValidation(target,report){
 target.replaceChildren();
 const heading=document.createElement('p');resultLabel(heading,report.status==='valid'?'success':report.status==='warnings'?'warning':'error',report.format.toUpperCase()+' · '+({valid:'Syntax valid',invalid:'Syntax errors detected',warnings:'Syntax valid with warnings',blocked:'Validation not completed'}[report.status]||report.status));heading.setAttribute('class','status');target.append(heading);
 const counts=document.createElement('p');counts.textContent=report.diagnostics.filter(d=>d.severity==='error').length+' errors · '+report.diagnostics.filter(d=>d.severity==='warning').length+' warnings';target.append(counts);
 const list=document.createElement('ul');for(const d of report.diagnostics){const li=document.createElement('li');resultLabel(li,d.severity==='error'?'error':'warning',d.severity.toUpperCase()+(d.line?' · Line '+d.line+', column '+d.column:'')+': '+d.message);list.append(li);}target.append(list);
 const note=document.createElement('p');note.className='muted';note.textContent='Syntax checks only. Not DayZ schema, dependency or deployment validation. Locations depend on the parser.';target.append(note);
}
export function exportReport(report){
 const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='amarok-validation-report.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
