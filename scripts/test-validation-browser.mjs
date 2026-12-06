import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../src/lib/validation.mjs',import.meta.url),'utf8');
for(const [name,type] of Object.entries({chromium,firefox,webkit})){
 const browser=await type.launch({headless:true});
 try{
  const page=await browser.newPage();
  const results=await page.evaluate(async source=>{
   const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
   try{
    const {validateText,browserXML}=await import(url);
    return [
     ['valid XML',validateText('<types><type name="Apple"><nominal>10</nominal></type></types>','auto',browserXML).status,'valid'],
     ['missing closing tag auto',validateText('<types><type name="Apple"><nominal>10</nominal></types>','auto',browserXML).status,'invalid'],
     ['missing closing tag explicit',validateText('<types><type name="Apple"><nominal>10</nominal></types>','xml',browserXML).status,'invalid'],
     ['unclosed root',validateText('<types>','xml',browserXML).status,'invalid'],
     ['malformed attribute',validateText('<types name=bad/>','xml',browserXML).status,'invalid'],
     ['multiple roots',validateText('<a/><b/>','xml',browserXML).status,'invalid'],
     ['valid JSON',validateText('{"enabled":true,"value":100}','auto',browserXML).status,'valid'],
     ['trailing comma',validateText('{"value":100,}','auto',browserXML).status,'invalid'],
     ['duplicate key',validateText('{"value":100,"value":200}','json',browserXML).status,'warnings'],
     ['empty input',validateText('','auto',browserXML).status,'blocked']
    ];
   }finally{URL.revokeObjectURL(url);}
  },source);
  for(const [label,actual,expected] of results)assert.equal(actual,expected,name+': '+label);
  console.log(name+': '+results.length+' real-browser assertions passed');
 }finally{await browser.close();}
}
