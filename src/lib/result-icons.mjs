const shapes={"error":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m9 9 6 6m0-6-6 6\"/>","warning":"<path d=\"M10.3 3.8 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z\"/><path d=\"M12 9v4m0 4h.01\"/>","success":"<circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"currentColor\" stroke=\"none\"/><path d=\"m7 12 3.2 3.2L17 8.5\" stroke=\"var(--result-check,#101214)\" stroke-width=\"2.2\"/>"};
export function resultLabel(target,kind,label){
 const safe=Object.hasOwn(shapes,kind)?kind:'warning';
 target.classList.add('result-label');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [key,value] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'2','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false',class:'result-icon result-'+safe}))svg.setAttribute(key,value);
 // Only fixed, locally defined SVG markup is used. Labels remain text.
 svg.innerHTML=shapes[safe];
 const span=document.createElement('span');span.textContent=label;span.className='result-'+safe;target.replaceChildren(svg,span);
}
