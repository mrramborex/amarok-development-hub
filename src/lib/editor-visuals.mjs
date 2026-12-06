// Shared visual controls augment the existing validated inputs; never mutate XML directly.
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const number=v=>String(v).trim()!==''&&Number.isFinite(Number(v))?Number(v):null;
export function durationText(seconds){if(!Number.isFinite(seconds)||seconds<0)return 'Enter nonnegative seconds.';const days=Math.floor(seconds/86400),hours=Math.floor(seconds%86400/3600),mins=Math.floor(seconds%3600/60),secs=seconds%60;return [days?days+'d':'',hours?hours+'h':'',mins?mins+'m':'',secs||seconds===0?secs+'s':''].filter(Boolean).join(' ');}
export function fieldVisual(row,input,options={}){
 if(input.disabled)return;
 const panel=el('div');panel.className='editor-visual';
 const original=input.type==='checkbox'?String(input.checked):input.value;
 const info=el('p');info.className='visual-readout';panel.append(info);
 let slider=null,fill=null,track=null;
 if(options.kind==='fraction'||options.kind==='percent'){
  slider=el('input');slider.type='range';slider.min='0';slider.max=options.kind==='fraction'?'1':'100';slider.step=options.kind==='fraction'?'0.01':'1';slider.setAttribute('aria-label',options.label+' visual adjustment');
  slider.addEventListener('input',()=>{if(input.disabled)return;input.value=slider.value;input.dispatchEvent(new Event('input',{bubbles:true}));});
  track=el('div');track.className='visual-track'+(options.damage?' visual-damage':'');fill=el('div');fill.className='visual-fill';track.append(fill);panel.append(track,slider);
  const scale=el('div');scale.className='visual-scale';for(const t of ['0%','25%','50%','75%','100%'])scale.append(el('span',t));panel.append(scale);
 }
 if(options.kind==='toggle'&&input.tagName==='SELECT'){
  const controls=el('div');controls.className='visual-toggle';for(const value of ['0','1']){const button=el('button',value==='0'?'Off':'On');button.type='button';button.dataset.value=value;button.addEventListener('click',()=>{if(input.disabled)return;input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));});controls.append(button);}panel.append(controls);
 }
 const restore=el('button','Restore field');restore.type='button';restore.className='visual-restore';restore.addEventListener('click',()=>{if(input.disabled)return;if(input.type==='checkbox')input.checked=original==='true';else input.value=original;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));});panel.append(restore);
 const refresh=()=>{const n=number(input.value),raw=input.type==='checkbox'?String(input.checked):input.value;let msg=raw===original?'Loaded value unchanged':'Loaded value: '+original+' → '+raw;
 if(options.kind==='duration')msg=durationText(n??-1)+' · '+msg;
 if(options.kind==='distance')msg=n!==null&&n>=0?n.toLocaleString()+' m · '+(n/1000).toLocaleString()+' km · '+msg:'Enter nonnegative meters.';
 if(slider){const max=Number(slider.max),valid=n!==null&&n>=0&&n<=max;slider.disabled=!valid||input.disabled;if(!valid&&options.kind==='percent'&&n===-1){slider.disabled=input.disabled;slider.value='0';msg='-1: unspecified quantity · '+msg;}else if(valid){slider.value=String(n);const pct=n/max*100;msg=(options.damage?pct.toFixed(1)+'% damage · '+(100-pct).toFixed(1)+'% remaining health equivalent':pct.toFixed(1)+'%')+' · '+msg;}else msg='Outside visual range; review input. '+msg;
 track.hidden=!valid;fill.style.width=valid?(options.damage?100-n/max*100:n/max*100)+'%':'0%';}
 for(const b of panel.querySelectorAll('[data-value]')){b.setAttribute('aria-pressed',String(b.dataset.value===input.value));b.disabled=input.disabled||!['0','1'].includes(input.value);}
 info.textContent=msg;restore.disabled=input.disabled||raw===original;};
 input.addEventListener('input',refresh);input.addEventListener('change',refresh);row.append(panel);refresh();
}
export function rangeVisual(container,low,high,options={}){
 if(!low||!high)return;const panel=el('section');panel.className='editor-range';panel.append(el('h3',options.label||'Range preview'));const readout=el('p'),track=el('div');track.className='visual-track';const fill=el('div');fill.className='visual-range-fill';track.append(fill);panel.append(readout,track);
 const scale=el('div');scale.className='visual-scale';const labels=[0,1,2,3,4].map(()=>el('span'));scale.append(...labels);panel.append(scale);
 const update=()=>{const a=number(low.value),b=number(high.value),max=options.max??Math.max(1,a??0,b??0);const valid=a!==null&&b!==null&&a>=0&&b>=a&&b<=max;track.hidden=!valid;scale.hidden=!valid;readout.textContent=valid?(options.max===1?(a*100).toFixed(1)+'% – '+(b*100).toFixed(1)+'%':a+' – '+b)+(options.unit?' '+options.unit:''):'Range unavailable: check bounds or unspecified values.';if(valid){fill.style.left=(a/max*100)+'%';fill.style.width=((b-a)/max*100)+'%';labels.forEach((l,i)=>l.textContent=options.max===1?i*25+'%':String(Math.round(max*i/4)));}};
 low.addEventListener('input',update);high.addEventListener('input',update);container.append(panel);update();
}
export function xmlPreview(container,entry,collect,apply){
 const panel=el('details');panel.className='editor-xml-preview';panel.append(el('summary','Live XML preview (unapplied values)'));const note=el('p','Preview only. Apply changes to update the working copy.');const code=el('pre');panel.append(note,code);const update=()=>{try{const clone=entry.cloneNode(true);apply(clone,collect());code.textContent=new XMLSerializer().serializeToString(clone);note.textContent='Preview only — original and working XML remain unchanged until Apply.';}catch(e){code.textContent='';note.textContent='Preview unavailable: '+(e instanceof Error?e.message:String(e));}};
 panel.addEventListener('toggle',()=>{if(panel.open)update();});container.addEventListener('input',()=>{if(panel.open)update();});container.addEventListener('change',()=>{if(panel.open)update();});container.append(panel);
}
export function damageDemo(container){
 const panel=el('section');panel.className='detail-panel editor-damage-demo';panel.append(el('h2','Interactive damage explanation'));const read=el('p'),track=el('div');track.className='visual-track visual-damage';const fill=el('div');fill.className='visual-fill';track.append(fill);const slider=el('input');slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.value='25';slider.setAttribute('aria-label','Example applied damage');const code=el('pre'),note=el('p','Learning example only. This does not edit any loaded item. Actual condition labels depend on item health thresholds.');const update=()=>{const n=Number(slider.value);read.textContent='Applied damage: '+n+'% · Remaining health equivalent: '+(100-n)+'%';fill.style.width=(100-n)+'%';code.textContent='<damage min="'+(n/100).toFixed(2)+'" max="'+(n/100).toFixed(2)+'"/>';};slider.addEventListener('input',update);panel.append(read,track,slider,code,note);container.append(panel);update();
}
