import {chernarus,inBounds,worldToNormalized,normalizedToWorld,worldDistance} from './terrain-engine.mjs';
export function mountTerrainMap(root,terrain=chernarus){
 const find=k=>root.querySelector('[data-ate="'+k+'"]'),svg=find('surface'),ns='http://www.w3.org/2000/svg';
 let imageReady=false,imageVisible=true,brightness=1.4,opacity=.35;
 const raster=elImage();
 function elImage(){return document.createElementNS(ns,'image');}
 let zoom=1,ox=0,oy=0,grid=true,measure=false,markers=[],cursor=null,ends=[],drag=null;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const el=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
 const screen=p=>{const {u,v}=worldToNormalized(p,terrain);return {x:(u-ox)*600*zoom,y:(v-oy)*600*zoom};};
 const coord=(x,y)=>normalizedToWorld({u:clamp(ox+x/(600*zoom),0,1),v:clamp(oy+y/(600*zoom),0,1)},terrain);
 const bounds=()=>{ox=clamp(ox,0,1-1/zoom);oy=clamp(oy,0,1-1/zoom);};
 const read=p=>{cursor=p;find('coords').textContent='X '+p.x.toFixed(2)+' · Z '+p.z.toFixed(2);find('copy').disabled=false;};
 function render(){svg.replaceChildren();if(imageReady&&imageVisible){raster.style.filter=`brightness(${brightness})`;raster.setAttribute('x',String(-ox*600*zoom));raster.setAttribute('y',String(-oy*600*zoom));raster.setAttribute('width',String(600*zoom));raster.setAttribute('height',String(600*zoom));svg.append(raster);}if(grid){for(let i=0;i<=15;i++){const x=(i/15-ox)*600*zoom,y=(i/15-oy)*600*zoom;if(x>=0&&x<=600){const t=el('text',{x:Math.min(x+3,570),y:596,fill:'#fff','font-size':9,stroke:'#222923','stroke-width':2,'paint-order':'stroke'});t.textContent=Math.round(coord(x,0).x);svg.append(t);}if(y>=0&&y<=600){const t=el('text',{x:3,y:Math.max(34,Math.min(y-3,580)),fill:'#fff','font-size':9,stroke:'#222923','stroke-width':2,'paint-order':'stroke'});t.textContent=Math.round(coord(0,y).z);svg.append(t);}svg.append(el('line',{x1:x,y1:0,x2:x,y2:600,stroke:imageReady&&imageVisible?'#f5f1d9':'#66705f','stroke-opacity':opacity,'stroke-width':.6}),el('line',{x1:0,y1:y,x2:600,y2:y,stroke:imageReady&&imageVisible?'#f5f1d9':'#66705f','stroke-opacity':opacity,'stroke-width':.6}));}}
 const visible=markers.filter(m=>inBounds(m.p,terrain)).map(m=>({...m,q:screen(m.p)}));
 const ordered=visible.slice().sort((a,b)=>({existing:0,original:1,proposed:2}[a.kind]??0)-({existing:0,original:1,proposed:2}[b.kind]??0));
 for(const m of ordered){const q=m.q;const shared=m.kind==='original'&&visible.some(n=>n.kind==='proposed'&&Math.hypot(n.q.x-q.x,n.q.y-q.y)<.1);const dot=el('circle',{cx:q.x,cy:q.y,r:shared?9:m.kind==='existing'?4:m.kind==='proposed'?6:7,fill:shared?'none':m.kind==='original'?'#94b8db':m.kind==='proposed'?'#d4b36b':'#b7b9b4',stroke:shared?'#94b8db':'#222923','stroke-width':shared?2:1});const title=el('title',{});title.textContent=m.label||m.kind;dot.append(title);svg.append(dot);}
 const occupied=[{x:5,y:5,w:108,h:24}];const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 for(const m of ordered){if(m.kind==='existing'||!m.label)continue;const q=m.q;if(q.x<0||q.x>600||q.y<0||q.y>600)continue;const t=el('text',{x:0,y:0,fill:m.kind==='original'?'#a9ccef':'#f2d38e','font-size':11,'pointer-events':'none'});t.textContent=m.label;svg.append(t);const w=Math.min(590,Math.max(36,t.getComputedTextLength()+12)),h=18;const right=q.x+12,left=q.x-w-12;const ys=[q.y-23,q.y+7,q.y-43,q.y+27];const candidates=ys.flatMap(y=>[right,left].map(x=>({x:clamp(x,2,598-w),y:clamp(y,2,598-h),w,h})));const avoidsDots=b=>!visible.some(n=>intersects(b,{x:n.q.x-8,y:n.q.y-8,w:16,h:16}));const b=candidates.find(b=>avoidsDots(b)&&!occupied.some(a=>intersects(a,b)))||candidates.find(b=>!occupied.some(a=>intersects(a,b)));if(!b){t.remove();continue;}occupied.push(b);const bg=el('rect',{x:b.x,y:b.y,width:w,height:h,rx:3,fill:'#171a18','fill-opacity':.94,stroke:'#4d5048','stroke-width':.5,'pointer-events':'none'});svg.insertBefore(bg,t);t.setAttribute('x',String(b.x+6));t.setAttribute('y',String(b.y+12));}

 if(ends.length){const a=screen(ends[0]);svg.append(el('circle',{cx:a.x,cy:a.y,r:5,fill:'#f4df9a'}));if(ends.length===2){const b=screen(ends[1]);svg.append(el('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:'#f4df9a','stroke-width':2}),el('circle',{cx:b.x,cy:b.y,r:5,fill:'#f4df9a'}));}}
 svg.append(el('rect',{x:5,y:5,width:108,height:24,rx:3,fill:'#222923','fill-opacity':.85}));const label=el('text',{x:12,y:22,fill:'#eee','font-size':13});label.textContent='N ↑   ·   '+zoom.toFixed(1)+'×';svg.append(label);const meter=worldDistance(coord(0,300),coord(100,300),terrain);if(find('scale'))find('scale').textContent='Scale: '+Math.round(meter)+' m / ⅙ map width';}
 function scale(f,x=300,y=300){const u=ox+x/(600*zoom),v=oy+y/(600*zoom);zoom=clamp(zoom*f,1,48);ox=u-x/(600*zoom);oy=v-y/(600*zoom);bounds();render();}
 const touches=new Map();let pinch=null;
 svg.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;touches.set(e.pointerId,local(e));if(touches.size===2){const [a,b]=[...touches.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y)};drag=null;svg.setPointerCapture(e.pointerId);e.stopImmediatePropagation();}},true);
 svg.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,local(e));if(!pinch||touches.size!==2)return;const [a,b]=[...touches.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(d>1&&pinch.distance>1)scale(d/pinch.distance,(a.x+b.x)/2,(a.y+b.y)/2);pinch.distance=d;e.stopImmediatePropagation();},true);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(name,e=>{touches.delete(e.pointerId);if(pinch){if(!touches.size)pinch=null;drag=null;e.stopImmediatePropagation();}},true);
 function local(e){const r=svg.getBoundingClientRect();return {x:(e.clientX-r.left)*600/r.width,y:(e.clientY-r.top)*600/r.height};}
 svg.addEventListener('pointerdown',e=>{if(pinch||drag||e.button!==0)return;const p=local(e);drag={id:e.pointerId,x:p.x,y:p.y,ox,oy,moved:false};svg.setPointerCapture(e.pointerId);});
 svg.addEventListener('pointermove',e=>{const p=local(e);if(drag&&drag.id===e.pointerId){const dx=p.x-drag.x,dy=p.y-drag.y;if(Math.hypot(dx,dy)>4)drag.moved=true;if(drag.moved){ox=drag.ox-dx/(600*zoom);oy=drag.oy-dy/(600*zoom);bounds();render();}}read(coord(p.x,p.y));});
 svg.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const p=local(e);if(!drag.moved){const c=coord(p.x,p.y);read(c);if(measure){if(ends.length===2)ends=[];ends.push(c);find('distance').textContent=ends.length===2?'Distance: '+worldDistance(...ends,terrain).toFixed(2)+' m':'Select second point.';render();}}drag=null;});
 svg.addEventListener('pointercancel',()=>{drag=null;});svg.addEventListener('lostpointercapture',()=>{drag=null;});
 svg.addEventListener('wheel',e=>{e.preventDefault();const p=local(e);scale(e.deltaY<0?1.25:.8,p.x,p.y);},{passive:false});
 svg.addEventListener('keydown',e=>{if(['+','=','-','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='+'||e.key==='=')scale(1.5);else if(e.key==='-')scale(1/1.5);else{ox+=((e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*.1)/zoom;oy+=((e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)*.1)/zoom;bounds();render();}}});
 const brightnessInput=find('brightness'),opacityInput=find('opacity');
 if(brightnessInput)brightnessInput.oninput=()=>{brightness=Number(brightnessInput.value);render();};
 if(opacityInput)opacityInput.oninput=()=>{opacity=Number(opacityInput.value);render();};
 if(find('goto'))find('goto').onclick=()=>{const x=find('goto-x'),z=find('goto-z');const p={x:Number(x.value),z:Number(z.value)};if(!x.value.trim()||!z.value.trim()||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!inBounds(p,terrain)){find('notice').textContent='Enter valid X/Z coordinates within the terrain.';return;}const {u,v}=worldToNormalized(p,terrain);zoom=Math.max(zoom,4);ox=u-.5/zoom;oy=v-.5/zoom;bounds();read(p);render();find('notice').textContent='Navigated to coordinates.';};
 document.addEventListener('fullscreenchange',()=>{find('full').textContent=document.fullscreenElement===root?'Exit fullscreen':'Fullscreen';});
 find('in').onclick=()=>scale(1.5);find('out').onclick=()=>scale(1/1.5);find('reset').onclick=()=>{zoom=1;ox=oy=0;render();};
 find('grid').onclick=()=>{grid=!grid;find('grid').setAttribute('aria-pressed',String(grid));render();};
 find('measure').onclick=()=>{measure=!measure;ends=[];find('measure').setAttribute('aria-pressed',String(measure));find('distance').textContent=measure?'Select first point.':'Measurement off.';render();};
 find('full').onclick=async()=>{try{if(document.fullscreenElement===root)await document.exitFullscreen();else await root.requestFullscreen();}catch{find('notice').textContent='Fullscreen unavailable in this browser.';}};
 find('copy').onclick=async()=>{if(!cursor)return;try{await navigator.clipboard.writeText(cursor.x.toFixed(2)+', '+cursor.z.toFixed(2));find('notice').textContent='Coordinates copied.';}catch{find('notice').textContent='Clipboard unavailable; copy the displayed coordinates manually.';}};
 const layer=find('layer'),state=find('layer-status');
 const syncLayer=()=>{layer.disabled=!imageReady;layer.setAttribute('aria-pressed',String(imageReady&&imageVisible));state.textContent=imageReady&&imageVisible?'Official ChernarusPlus terrain image · CE revision 1.23 · 2048 × 2048 · provisional alignment (not verified for 1.30).':imageReady?'Schematic mode · imagery hidden.':'Schematic fallback · official imagery unavailable or loading.';render();};
 layer.onclick=()=>{imageVisible=!imageVisible;syncLayer();};
 const url=root.dataset.terrainImage;
 if(url){const probe=new Image();probe.onload=()=>{if(probe.naturalWidth!==terrain.imageWidth||probe.naturalHeight!==terrain.imageHeight){state.textContent='Schematic fallback · unexpected image dimensions.';return;}raster.setAttribute('href',url);raster.setAttribute('preserveAspectRatio','none');imageReady=true;syncLayer();};probe.onerror=()=>{state.textContent='Schematic fallback · image failed to load.';};probe.src=url;}
 raster.addEventListener('error',()=>{imageReady=false;syncLayer();state.textContent='Schematic fallback · terrain image failed to render.';});
 syncLayer();return {setMarkers(next){markers=next;render();}};
}
