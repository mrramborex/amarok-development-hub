import assert from 'node:assert/strict';
import {validateText,validateJSON,location,xmlParserErrors,browserXML} from '../src/lib/validation.mjs';
assert.equal(validateText('{"a":1}','json').status,'valid');
assert.equal(validateText('{"a":1,}','json').status,'invalid');
assert.equal(validateText('{"a":1,"a":2}','json').status,'warnings');
assert.equal(validateJSON('{"a":1,"\\u0061":2}').length,1);
assert.equal(validateJSON('{"a":{"x":1},"b":{"x":2}}').length,0);
assert.equal(validateJSON('{"a":[{"x":1,"x":2}],"x":3}').length,1);
assert.equal(validateJSON('{"a":"\\\"a\\\": 2","b":1}').length,0);
assert.deepEqual(location('a\r\nb',3),{line:2,column:1});
assert.equal(validateText('','json').status,'blocked');
assert.equal(validateText('x'.repeat(5*1024*1024+1),'json').status,'blocked');
assert.equal(validateText('<!DOCTYPE x><x/>','xml',()=>{throw Error('must not call');}).status,'blocked');
assert.equal(validateText('<x/>','xml',()=>[]).status,'valid');
assert.equal(validateText('<x>','xml',()=>[{severity:'error',message:'fake parser error'}]).status,'invalid');
console.log('Validation engine unit tests passed (XML adapter mocked; browser acceptance required).');

const fake=(ns)=>({documentElement:{localName:'types'},getElementsByTagName:()=>[{localName:'types'},{localName:'parsererror',namespaceURI:ns,textContent:'error on line 4 at column 9: mismatched tag'}]});
for(const ns of ['http://www.mozilla.org/newlayout/xml/parsererror.xml','http://www.w3.org/1999/xhtml',null]){
 const d=xmlParserErrors(fake(ns));assert.equal(d.length,1);assert.equal(d[0].line,4);assert.equal(d[0].column,9);
}
assert.equal(xmlParserErrors({documentElement:null}).length,1);
assert.equal(xmlParserErrors({documentElement:{localName:'types'},getElementsByTagName:()=>[{localName:'types'}]}).length,0);
globalThis.DOMParser=class{parseFromString(){return {documentElement:{localName:'types'},getElementsByTagName:()=>[{localName:'types'}]};}};
assert.equal(validateText('<types/>','xml',browserXML).status,'invalid');
delete globalThis.DOMParser;
console.log('XML parser-error namespace and fail-closed regression tests passed.');
