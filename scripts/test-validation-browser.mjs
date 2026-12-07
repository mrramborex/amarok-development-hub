import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../src/lib/validation.mjs',import.meta.url),'utf8');
const icons=await readFile(new URL('../src/lib/result-icons.mjs',import.meta.url),'utf8');
const types=await readFile(new URL('../src/lib/types-editor.mjs',import.meta.url),'utf8');
const events=await readFile(new URL('../src/lib/events-editor.mjs',import.meta.url),'utf8');
const spawn=await readFile(new URL('../src/lib/spawnable-editor.mjs',import.meta.url),'utf8');
const visuals=await readFile(new URL('../src/lib/editor-visuals.mjs',import.meta.url),'utf8');
const utility=await readFile(new URL('../src/lib/utility-visuals.mjs',import.meta.url),'utf8');
const positionSource=await readFile(new URL('../src/lib/positions-editor.mjs',import.meta.url),'utf8');
const globalsSource=await readFile(new URL('../src/lib/globals-editor.mjs',import.meta.url),'utf8');
const classnameRegistry=await readFile(new URL('../src/lib/classname-registry.mjs',import.meta.url),'utf8');
const classnameReplacement=await readFile(new URL('../src/lib/classname-replacement.mjs',import.meta.url),'utf8');
const classnameImport=await readFile(new URL('../src/lib/classname-import.mjs',import.meta.url),'utf8');
for(const [name,type] of Object.entries({chromium,firefox,webkit})){
 const browser=await type.launch({headless:true});
 try{
  const page=await browser.newPage();
  const results=await page.evaluate(async ({source,icons,types,events,spawn,visuals,utility,positionSource,globalsSource,classnameRegistry,classnameImport,classnameReplacement})=>{
   const iconUrl=URL.createObjectURL(new Blob([icons],{type:'text/javascript'}));
   const url=URL.createObjectURL(new Blob([source.replace("'./result-icons.mjs'",JSON.stringify(iconUrl))],{type:'text/javascript'}));
   const utilityUrl=URL.createObjectURL(new Blob([utility],{type:'text/javascript'}));
   const visualUrl=URL.createObjectURL(new Blob([visuals],{type:'text/javascript'}));
   const positionUrl=URL.createObjectURL(new Blob([positionSource.replace("'./validation.mjs'",JSON.stringify(url))],{type:'text/javascript'}));
   const spawnUrl=URL.createObjectURL(new Blob([spawn.replace("'./validation.mjs'",JSON.stringify(url))],{type:'text/javascript'}));
   const eventsUrl=URL.createObjectURL(new Blob([events.replace("'./validation.mjs'",JSON.stringify(url))],{type:'text/javascript'}));
   const typesUrl=URL.createObjectURL(new Blob([types.replace("'./validation.mjs'",JSON.stringify(url))],{type:'text/javascript'}));
   try{
    const {validateText,browserXML,renderValidation}=await import(url);
    const iconChecks=[['valid','success','{"a":1}'],['invalid','error','{"a":1,}'],['warnings','warning','{"a":1,"a":2}']].map(([status,kind,input])=>{const node=document.createElement('div');const report=validateText(input,'json',browserXML);renderValidation(node,report);return ['render '+status+' icon and text',report.status===status&&!!node.querySelector('p svg.result-'+kind+'[aria-hidden="true"]')&&!!node.querySelector('p span.result-'+kind)?.textContent,true];});
    const {openTypes,entriesOf,attributeSlots,applyItem,serializeTypes,itemSnapshot,planBulk,applyBulk}=await import(typesUrl);
    const doc=openTypes('<types><type name="Apple"><nominal>10</nominal><flags count_in_map="1" count_in_player="0" custom="keep"/><usage name="Town"/><usage name="Village"/><category name="food"/><value name="Tier1"/><tag name="floor"/><custom>keep</custom></type></types>'),entry=entriesOf(doc)[0];
    const before=itemSnapshot(entry);const count=applyItem(entry,{nominal:'20'},{'flags:count_in_map':'0','usage:1':'Military','category:0':'tools','value:0':'Tier2','tag:0':'shelves'});const after=itemSnapshot(entry);
    let rejected=false;try{applyItem(entry,{nominal:'30'},{'flags:count_in_map':'2'});}catch{rejected=true;}
    const xml=serializeTypes(doc);
    const typesChecks=[['attribute slots',attributeSlots(entry).length,7],['combined edit count',count,6],['original flag snapshot',before['flags:count_in_map'],'1'],['updated flag',after['flags:count_in_map'],'0'],['updated second usage',after['usage:1'],'Military'],['first usage retained',after['usage:0'],'Town'],['custom attribute and element preserved',xml.includes('custom="keep"')&&xml.includes('<custom>keep</custom>'),true],['invalid flag blocks numeric mutation',rejected&&itemSnapshot(entry).nominal==='20',true],['serialized XML valid',validateText(xml,'xml',browserXML).status,'valid']];
    const bulkDoc=openTypes('<types><type name="A"><nominal>10</nominal><min>5</min><custom>keep</custom></type><type name="B"><nominal>21</nominal></type><type name="C"><min>3</min></type></types>');
    const bulkEntries=entriesOf(bulkDoc),bp=planBulk(bulkDoc,[0,1,2],'nominal','percent','50');
    const pre= itemSnapshot(bulkEntries[0]).nominal;
    const applied=applyBulk(bulkDoc,bp);
    let staleRejected=false;try{applyBulk(bulkDoc,bp);}catch{staleRejected=true;}
    let badRejected=false;try{planBulk(bulkDoc,[0],'nominal','set','-1');}catch{badRejected=true;}
    const fixed=planBulk(bulkDoc,[0],'nominal','set','2');
    const bulkChecks=[['bulk preview nonmutating',pre,'10'],['bulk skips missing field',bp.skipped,1],['bulk applies selected values',applied,2],['bulk percentage rounding',itemSnapshot(bulkEntries[1]).nominal,'32'],['bulk stale plan rejected',staleRejected,true],['bulk invalid amount rejected',badRejected,true],['bulk warning preview',fixed.rows[0].warnings.some(w=>w.includes('exceeds nominal')),true],['bulk preserves custom XML',serializeTypes(bulkDoc).includes('<custom>keep</custom>'),true],['bulk unselected field remains',itemSnapshot(bulkEntries[2]).min,'3']];
    const {openEvents,eventEntries,applyEvent,eventSnapshot,eventWarnings,inspectChildren,serializeEvents,advancedSlots,applyAdvancedEvent,fullEventSnapshot,advancedWarnings,planEventBulk,applyEventBulk}=await import(eventsUrl);
    const ed=openEvents('<events><event name="Example"><nominal>10</nominal><min>5</min><max>20</max><active>1</active><position>fixed</position><children><child type="ExampleChild" min="1"/></children><custom>keep</custom></event></events>'),ee=eventEntries(ed)[0];
    const changed=applyEvent(ee,{nominal:'12',active:'0'});let invalid=false;try{applyEvent(ee,{nominal:'15',active:'2'});}catch{invalid=true;}
    const eventChecks=[['event entry count',eventEntries(ed).length,1],['event combined changes',changed,2],['event activation',eventSnapshot(ee).active,'0'],['event atomic rejection',invalid&&eventSnapshot(ee).nominal==='12',true],['event disabled warning',eventWarnings(ee).some(w=>w.includes('disabled')),true],['event child inspection',inspectChildren(ee)[0].type,'ExampleChild'],['event custom preservation',serializeEvents(ed).includes('<custom>keep</custom>'),true],['event XML valid',validateText(serializeEvents(ed),'xml',browserXML).status,'valid']];
    const ad=openEvents('<events><event name="Example"><nominal>10</nominal><position>fixed</position><limit>child</limit><flags deletable="1" init_random="0" remove_damaged="1" custom="keep"/><children><child type="First" min="1" max="5" lootmin="0" lootmax="2"/><child type="Second" min="2" max="6" extra="keep"/></children></event></events>'),ae=eventEntries(ad)[0];
    const originalAdvanced=fullEventSnapshot(ae),advancedCount=applyAdvancedEvent(ae,{nominal:'12'},{position:'random',limit:'parent','flags:deletable':'0','child:0:1:type':'NewChild','child:0:0:min':'8','child:0:0:lootmax':'3'});
    const advanced=fullEventSnapshot(ae);
    let badChild=false;try{applyAdvancedEvent(ae,{nominal:'15'},{'child:0:1:min':'-1'});}catch{badChild=true;}
    let missingFlag=false;try{applyAdvancedEvent(ae,{}, {'flags:unknown':'1'});}catch{missingFlag=true;}
    const advancedChecks=[['advanced slot count',advancedSlots(ae).length,13],['combined advanced edit count',advancedCount,7],['original mode snapshot',originalAdvanced.position,'fixed'],['placement updated',advanced.position,'random'],['limit updated',advanced.limit,'parent'],['flag updated',advanced['flags:deletable'],'0'],['second child independently edited',advanced['child:0:1:type'],'NewChild'],['first child retained',advanced['child:0:0:type'],'First'],['invalid child blocks numeric mutation',badChild&&fullEventSnapshot(ae).nominal==='12',true],['unknown attribute rejected',missingFlag,true],['child limit warning',advancedWarnings(ae).some(w=>w.includes('Child 1: min exceeds max')),true],['custom attributes retained',serializeEvents(ad).includes('custom="keep"')&&serializeEvents(ad).includes('extra="keep"'),true],['advanced serialized XML valid',validateText(serializeEvents(ad),'xml',browserXML).status,'valid']];
    const ebd=openEvents('<events><event name="A"><nominal>10</nominal><active>1</active><children><child type="Keep"/></children></event><event name="B"><nominal>21</nominal><active>1</active></event><event name="C"><active>0</active></event></events>'),ebe=eventEntries(ebd),ebp=planEventBulk(ebd,[0,1,2],'nominal','percent','50');
    const ebBefore=eventSnapshot(ebe[0]).nominal,ebApplied=applyEventBulk(ebd,ebp);
    let ebStale=false;try{applyEventBulk(ebd,ebp);}catch{ebStale=true;}
    let ebInvalid=false;try{planEventBulk(ebd,[0],'active','percent','50');}catch{ebInvalid=true;}
    const ebActive=planEventBulk(ebd,[0,2],'active','set','0');
    const ebChecks=[['event bulk preview nonmutating',ebBefore,'10'],['event bulk skips missing',ebp.skipped,1],['event bulk applies',ebApplied,2],['event bulk rounds',eventSnapshot(ebe[1]).nominal,'32'],['event bulk rejects stale plan',ebStale,true],['event bulk rejects activation percentage',ebInvalid,true],['event bulk activation unchanged count',ebActive.unchanged,1],['event bulk activation warning',ebActive.rows[0].warnings.some(w=>w.includes('disabled')),true],['event bulk activation applies',applyEventBulk(ebd,ebActive),1],['event bulk preserves child',inspectChildren(ebe[0])[0].type,'Keep']];
    const {openSpawnable,spawnEntries,spawnSlots,spawnPresets,spawnSnapshot,applySpawn,serializeSpawn,spawnFlags,spawnWarnings,applySpawnAdvanced,planSpawnBulk,applySpawnBulk}=await import(spawnUrl);
    const sd=openSpawnable('<spawnabletypes><type name="Example"><attachments chance="0.5"><item name="Battery" chance="1" custom="keep"/></attachments><cargo chance="0.2"><item name="Apple" chance="0.4"/><preset name="ExamplePreset"/></cargo><custom>keep</custom></type></spawnabletypes>'),se=spawnEntries(sd)[0];
    const sb=spawnSnapshot(se),sc=applySpawn(se,{'attachments:0:chance':'0.75','cargo:0:item:0:name':'Pear','cargo:0:item:0:chance':'0.25'}),sa=spawnSnapshot(se);
    let bad=false;try{applySpawn(se,{'attachments:0:chance':'0.1','cargo:0:item:0:chance':'1.5'});}catch{bad=true;}
    let rootBad=false;try{openSpawnable('<types/>');}catch{rootBad=true;}
    const sx=serializeSpawn(sd),spawnChecks=[['spawn entries',spawnEntries(sd).length,1],['spawn editable slots',spawnSlots(se).length,6],['spawn original chance',sb['attachments:0:chance'],'0.5'],['spawn combined changes',sc,3],['spawn group chance',sa['attachments:0:chance'],'0.75'],['spawn item classname',sa['cargo:0:item:0:name'],'Pear'],['spawn item chance',sa['cargo:0:item:0:chance'],'0.25'],['spawn preset preserved',spawnPresets(se)[0].attributes.name,'ExamplePreset'],['spawn atomic rejection',bad&&spawnSnapshot(se)['attachments:0:chance']==='0.75',true],['spawn custom preserved',sx.includes('custom="keep"')&&sx.includes('<custom>keep</custom>'),true],['spawn rejects wrong root',rootBad,true],['spawn export valid',validateText(sx,'xml',browserXML).status,'valid']];
    const sad=openSpawnable('<spawnabletypes><type name="Example"><damage min="0.1" max="0.3" custom="keep"/><hoarder/><attachments preset="ExampleA"/><cargo preset="ExampleB"/><custom>keep</custom></type></spawnabletypes>'),sae=spawnEntries(sad)[0],oldAdvanced=spawnSnapshot(sae);
    const advCount=applySpawnAdvanced(sae,{'damage:min':'0.4','cargo:0:preset':'ExampleC'},{unique:'1',hoarder:'0'}),newAdvanced=spawnSnapshot(sae);
    let advBad=false;try{applySpawnAdvanced(sae,{'damage:max':'1.1'},{unique:'0'});}catch{advBad=true;}
    const complex=openSpawnable('<spawnabletypes><type name="X"><unique custom="keep"/></type></spawnabletypes>'),cx=spawnEntries(complex)[0];let complexBad=false;try{applySpawnAdvanced(cx,{}, {unique:'0'});}catch{complexBad=true;}
    const advXml=serializeSpawn(sad),spawnAdvancedChecks=[['damage original',oldAdvanced['damage:min'],'0.1'],['advanced count',advCount,4],['damage updated',newAdvanced['damage:min'],'0.4'],['group preset updated',newAdvanced['cargo:0:preset'],'ExampleC'],['unique marker added',newAdvanced['flag:unique'],'1'],['hoarder marker removed',newAdvanced['flag:hoarder'],'0'],['damage warning',spawnWarnings(sae).some(w=>w.includes('exceeds')),true],['invalid damage blocks flag change',advBad&&spawnSnapshot(sae)['flag:unique']==='1',true],['complex flag preserved',complexBad&&serializeSpawn(complex).includes('custom="keep"'),true],['custom content retained',advXml.includes('custom="keep"')&&advXml.includes('<custom>keep</custom>'),true],['advanced XML valid',validateText(advXml,'xml',browserXML).status,'valid']];
    const {fieldVisual,rangeVisual,xmlPreview,durationText,damageDemo}=await import(visualUrl);
    const vr=document.createElement('div'),vi=document.createElement('input');vi.value='0.25';vr.append(vi);fieldVisual(vr,vi,{kind:'fraction',damage:true,label:'Damage'});const vs=vr.querySelector('input[type=range]');vs.value='0.5';vs.dispatchEvent(new Event('input'));const synced=vi.value,readout=vr.querySelector('.visual-readout').textContent;vr.querySelector('.visual-restore').click();const restored=vi.value;
    const lo=document.createElement('input'),hi=document.createElement('input');lo.value='0.1';hi.value='0.3';rangeVisual(vr,lo,hi,{max:1});const range=vr.querySelector('.visual-range-fill').style.width;
    const demo=document.createElement('div');damageDemo(demo);const demoSlider=demo.querySelector('input');demoSlider.value='50';demoSlider.dispatchEvent(new Event('input'));
    const pv=document.createElement('div');xmlPreview(pv,se,()=>({'attachments:0:chance':'0.1'}),applySpawn);const det=pv.querySelector('details');det.open=true;det.dispatchEvent(new Event('toggle'));
    const visualChecks=[['slider synchronizes input',synced,'0.5'],['damage readout',readout.includes('50.0% remaining health'),true],['restore field',restored,'0.25'],['duration conversion',durationText(90061),'1d 1h 1m 1s'],['range width',Math.round(parseFloat(range)),20],['demo XML live',demo.querySelector('pre').textContent.includes('0.50'),true],['preview clone not working document',spawnSnapshot(se)['attachments:0:chance'],'0.75'],['preview XML reflects value',pv.querySelector('pre').textContent.includes('chance="0.1"'),true]];
    const {textMetrics,lineSpan,jumpLine,mountTextTools,comparisonRegion,mountComparison,diagnosticTools,economyOverview,renderEconomyOverview}=await import(utilityUrl);
    const ut=document.createElement('textarea'),utHost=document.createElement('div');utHost.append(ut);ut.value='a\né\nc';const refreshUt=mountTextTools(ut);const utMetrics=textMetrics(ut.value);const utJump=jumpLine(ut,2,1),utSelected=ut.value.slice(ut.selectionStart,ut.selectionEnd);ut.value='new';refreshUt();const utRefresh=utHost.querySelector('.utility-metrics').textContent.includes('3');
    const cmp=comparisonRegion('a\nold\nz','a\nnew\nz');const cmpHost=document.createElement('div'),cmpAnchor=document.createElement('p');cmpHost.append(cmpAnchor);mountComparison(cmpAnchor)('a\nold\nz','a\nnew\nz');
    const diagHost=document.createElement('div');ut.value='a\nb';diagnosticTools(diagHost,{diagnostics:[{severity:'error',line:2,column:1}]},ut);diagHost.querySelector('button').click();const diagSelected=ut.value.slice(ut.selectionStart,ut.selectionEnd);
    const eo=economyOverview('<types><type name="A"/><type name="A"/><type/></types>',{status:'review',profile:{entry:'type'}}),eoHost=document.createElement('div');renderEconomyOverview(eoHost,eo);const eoSearch=eoHost.querySelector('input');eoSearch.value='A';eoSearch.dispatchEvent(new Event('input'));
    const utilityChecks=[['UTF8 metrics',utMetrics.bytes,6],['line count',utMetrics.lines,3],['line navigation',utJump&&utSelected==='é',true],['invalid line',lineSpan('a',2),null],['metrics refresh',utRefresh,true],['comparison first line',cmp.start,2],['comparison region',cmp.before[0],'old'],['comparison renders both values',cmpHost.textContent.includes('old')&&cmpHost.textContent.includes('new'),true],['diagnostic jump',diagSelected,'b'],['economy duplicate count',eo.duplicates,1],['economy missing count',eo.missing,1],['economy filter',eoHost.querySelectorAll('.bulk-list p').length,2]];
    const sbd=openSpawnable('<spawnabletypes><type name="A"><damage min="0.1" max="0.3"/><attachments chance="0.5"><item name="Battery" chance="0.2"/></attachments><cargo chance="0.4"><item name="Apple" chance="0.25"/><item name="Pear" chance="0.5"/></cargo><hoarder/></type><type name="B"><cargo chance="0.6"><item name="WaterBottle" chance="0.4"/></cargo></type><type name="C"><custom>keep</custom></type></spawnabletypes>'),sbe=spawnEntries(sbd);
    const sbp=planSpawnBulk(sbd,[0,1,2],'cargo-item','percent','20'),sbPre=spawnSnapshot(sbe[0])['cargo:0:item:0:chance'],sbCount=applySpawnBulk(sbd,sbp);
    let sbStale=false;try{applySpawnBulk(sbd,sbp);}catch{sbStale=true;}
    let sbInvalid=false;try{planSpawnBulk(sbd,[0,1],'cargo-item','percent','200');}catch{sbInvalid=true;}
    const sbDamage=planSpawnBulk(sbd,[0,1],'damage-both','set','0.2'),sbDamageCount=applySpawnBulk(sbd,sbDamage);
    const sbWarn=planSpawnBulk(sbd,[0],'damage-min','set','0.8');
    const sbGroup=planSpawnBulk(sbd,[0],'attachment-group','set','1');
    const sbBad=openSpawnable('<spawnabletypes><type name="X"><cargo chance="2"><item name="X" chance="0.3"/></cargo></type></spawnabletypes>'),sbSkip=planSpawnBulk(sbBad,[0],'cargo-group','set','0.5');
    const sbChecks=[['spawn bulk nonmutating preview',sbPre,'0.25'],['spawn bulk missing parent count',sbp.missing,1],['spawn bulk matches multiple items',sbp.matched,3],['spawn bulk applies three fields',sbCount,3],['spawn bulk relative result',spawnSnapshot(sbe[0])['cargo:0:item:0:chance'],'0.3'],['spawn bulk separate group unchanged',spawnSnapshot(sbe[0])['cargo:0:chance'],'0.4'],['spawn bulk stale rejected',sbStale,true],['spawn bulk out of range rejected',sbInvalid,true],['spawn bulk damage both bounds',sbDamageCount,2],['spawn bulk damage maximum updated',spawnSnapshot(sbe[0])['damage:max'],'0.2'],['spawn bulk damage warning',sbWarn.rows[0].warnings.some(w=>w.includes('exceeds')),true],['spawn bulk attachment group target',sbGroup.rows[0].key,'attachments:0:chance'],['spawn bulk invalid original skipped',sbSkip.invalid,1],['spawn bulk preserves marker and custom content',serializeSpawn(sbd).includes('<hoarder/>')&&serializeSpawn(sbd).includes('<custom>keep</custom>'),true]];
    const {openPositions,eventGroups,positions,positionSnapshot,applyPosition,horizontal,horizontalDistance,positionWarnings,plotTransform,serializePositions}=await import(positionUrl);
    const pd=openPositions('<eventposdef><event name="Example"><pos x="100" z="200" a="90" group="Keep"/><pos x="103" z="204" y="12"/><pos x="100" z="200" custom="keep"/></event></eventposdef>'),pg=eventGroups(pd)[0],pp=positions(pg),oldP=positionSnapshot(pp[0]);
    const distanceP=horizontalDistance(oldP,positionSnapshot(pp[1])),warnP=positionWarnings(pp[0],pg).length;
    let invalidP=false;try{applyPosition(pp[0],{x:'120',a:'361'});}catch{invalidP=true;}
    const unchangedP=positionSnapshot(pp[0]).x;
    const countP=applyPosition(pp[0],{x:'110.25',a:'-45'});let missingP=false;try{applyPosition(pp[0],{y:'10'});}catch{missingP=true;}
    let rootP=false;try{openPositions('<events/>');}catch{rootP=true;}
    const transformP=plotTransform([{x:100,z:100},{x:200,z:200}]),p1=transformP.project({x:100,z:100}),p2=transformP.project({x:200,z:200});
    const posChecks=[['position groups',eventGroups(pd).length,1],['positions count',pp.length,3],['horizontal distance',distanceP,5],['overlap warning',warnP,1],['invalid angle atomic rejection',invalidP&&unchangedP==='100',true],['position edit count',countP,2],['decimal coordinate retained',positionSnapshot(pp[0]).x,'110.25'],['negative angle retained',positionSnapshot(pp[0]).a,'-45'],['missing elevation rejected',missingP,true],['existing elevation preserved',positionSnapshot(pp[1]).y,'12'],['wrong root rejected',rootP,true],['plot north up east right',p2.x>p1.x&&p2.y<p1.y,true],['group and custom attributes preserved',serializePositions(pd).includes('group="Keep"')&&serializePositions(pd).includes('custom="keep"'),true],['position XML valid',validateText(serializePositions(pd),'xml',browserXML).status,'valid']];
    const globalsUrl=URL.createObjectURL(new Blob([globalsSource.replace("'./validation.mjs'",JSON.stringify(url))],{type:'text/javascript'}));
    const globalChecks=[];
    try{
     const {reference,checkGlobal,openGlobals,globalEntries,applyGlobals,serializeGlobals}=await import(globalsUrl);
     const check=(label,actual,expected=true)=>globalChecks.push(['globals '+label,actual,expected]);
     const rejects=fn=>{try{fn();return false;}catch{return true;}};
     check('reference count',reference.length,30);
     check('unique reference names',new Set(reference.map(r=>r.name)).size,30);
     check('all reference defaults valid',reference.every(r=>!checkGlobal(r.type,r.value)));
     check('malformed XML rejected',rejects(()=>openGlobals('<variables>')));
     check('wrong root rejected',rejects(()=>openGlobals('<types/>')));
     check('namespaced root rejected',rejects(()=>openGlobals('<variables xmlns="urn:test"/>')));
     check('DTD rejected',rejects(()=>openGlobals('<!DOCTYPE variables><variables/>')));
     check('empty rejected',rejects(()=>openGlobals('')));
     check('integer minimum accepted',checkGlobal('0','-2147483648'),'');
     check('integer maximum accepted',checkGlobal('0','2147483647'),'');
     check('integer overflow rejected',!!checkGlobal('0','2147483648'));
     check('fractional integer rejected',!!checkGlobal('0','1.5'));
     check('finite decimal accepted',checkGlobal('1','0.82'),'');
     check('infinite decimal rejected',!!checkGlobal('1','1e999'));
     check('unknown type rejected',!!checkGlobal('2','abc'));
     const gd=openGlobals('<variables><!--keep--><var name="AnimalMaxCount" type="0" value="200" custom="keep"/><var name="LootDamageMax" type="1" value="0.82"/><var name="CustomMod" type="2" value="abc"/><var name="TimeLogin" type="0" value="15"/><var name="TimeLogin" type="0" value="20"/><var name="FoodDecay" type="1" value="1"/><var name="ZombieMaxCount" type="0" value="1000"><custom/></var><var name="TimeLogout" type="0"/><custom>keep</custom></variables>');
     const ge=globalEntries(gd),change=(index,after)=>({index,name:ge[index].name,before:ge[index].value,after});
     check('entry count',ge.length,8);
     check('known editable',ge[0].editable);
     check('unknown read only',!ge[2].editable);
     check('duplicate read only',!ge[3].editable&&!ge[4].editable);
     check('mismatched type read only',!ge[5].editable);
     check('complex read only',!ge[6].editable);
     check('missing value read only',!ge[7].editable);
     check('invalid batch rejected',rejects(()=>applyGlobals(gd,[change(0,'300'),change(1,'1.1')])));
     check('atomic rejection',globalEntries(gd)[0].value,'200');
     check('duplicate change rejected',rejects(()=>applyGlobals(gd,[change(0,'300'),change(0,'400')])));
     check('custom mutation rejected',rejects(()=>applyGlobals(gd,[change(2,'new')])));
     check('valid edit count',applyGlobals(gd,[change(0,'300'),change(1,'0.5')]),2);
     check('updated integer',globalEntries(gd)[0].value,'300');
     check('updated decimal',globalEntries(gd)[1].value,'0.5');
     check('stale edit rejected',rejects(()=>applyGlobals(gd,[change(0,'400')])));
     const gx=serializeGlobals(gd);
     check('unknown content preserved',gx.includes('name="CustomMod" type="2" value="abc"')&&gx.includes('<custom>keep</custom>'));
     check('comment and attributes preserved',gx.includes('<!--keep-->')&&gx.includes('custom="keep"'));
     check('serialized XML reload',globalEntries(openGlobals(gx)).length,8);
     check('no-op edit',applyGlobals(gd,[{index:0,name:'AnimalMaxCount',before:'300',after:'300'}]),0);
    }finally{URL.revokeObjectURL(globalsUrl);}
    const registryUrl=URL.createObjectURL(new Blob([classnameRegistry],{type:'text/javascript'}));
    const importUrl=URL.createObjectURL(new Blob([classnameImport.replace("'./classname-registry.mjs'",JSON.stringify(registryUrl)).replace("'./validation.mjs'",JSON.stringify(url))],{type:'text/javascript'}));
    const classnameChecks=[];
    try{
     const {buildRegistry}=await import(registryUrl),{previewImport,diagnoseImport,detectFormat}=await import(importUrl);
     const check=(label,actual,expected)=>classnameChecks.push(['classname '+label,actual,expected]);
     const rejects=fn=>{try{fn();return false;}catch{return true;}};
     const registry=buildRegistry([{name:'Apple',sourceId:'vanilla'}]);
     const txt=previewImport('Apple\napple\nApple\nCustomThing\nbad name','mod');
     const d=diagnoseImport(txt,registry);
     check('TXT auto format',txt.format,'txt');check('TXT valid rows',txt.records.length,4);check('TXT invalid rows',txt.issues.length,1);
     check('exact matches',d.exact,2);check('case mismatch',d.caseVariants,1);check('duplicate',d.duplicates,1);check('unknown',d.unrecognized,1);check('provenance',d.rows[0].sources[0],'vanilla');
     check('JSON array',previewImport('["Apple",{"name":"Pear"}]','mod').records.length,2);
     check('JSON wrapper',previewImport('{"classnames":["Apple"]}','mod').records.length,1);
     check('JSON unsupported shape',rejects(()=>previewImport('{"name":"Apple"}','mod')),true);
     check('JSON duplicate properties rejected',rejects(()=>previewImport('{"classnames":[],"classnames":["Apple"]}','mod')),true);
     check('JSON malformed',rejects(()=>previewImport('[bad]','mod')),true);
     check('types only named entries',previewImport('<types><type name="Apple"><category name="food"/></type></types>','mod').records.length,1);
     check('event children only',previewImport('<events><event name="NotClass"><children><child type="Apple"/></children></event></events>','mod').records[0].name,'Apple');
     check('spawnables',previewImport('<spawnabletypes><type name="Car"><attachments><item name="Battery"/></attachments><cargo><item name="Apple"/></cargo></type></spawnabletypes>','mod').records.length,3);
     check('map groups',previewImport('<prototype><group name="Land_Test"/></prototype>','mod').records[0].kind,'map-group');
     check('wrong root',rejects(()=>previewImport('<variables/>','mod')),true);
     check('malformed XML',rejects(()=>previewImport('<types>','mod')),true);
     check('DTD rejected',rejects(()=>previewImport('<!DOCTYPE types><types/>','mod')),true);
     check('missing source',rejects(()=>previewImport('Apple','')),true);
     check('empty input',rejects(()=>previewImport('','mod')),true);
    }finally{URL.revokeObjectURL(importUrl);URL.revokeObjectURL(registryUrl);}
    const replacementRegistryUrl=URL.createObjectURL(new Blob([classnameRegistry],{type:'text/javascript'}));
    const replacementImportUrl=URL.createObjectURL(new Blob([classnameImport.replace("'./classname-registry.mjs'",JSON.stringify(replacementRegistryUrl)).replace("'./validation.mjs'",JSON.stringify(url))],{type:'text/javascript'}));
    const replacementUrl=URL.createObjectURL(new Blob([classnameReplacement.replace("'./classname-registry.mjs'",JSON.stringify(replacementRegistryUrl)).replace("'./classname-import.mjs'",JSON.stringify(replacementImportUrl)).replace("'./validation.mjs'",JSON.stringify(url))],{type:'text/javascript'}));
    try{
     const {planReplacement,parseRules}=await import(replacementUrl);
     const check=(label,actual,expected)=>classnameChecks.push(['replacement '+label,actual,expected]);
     const rejects=fn=>{try{fn();return false;}catch{return true;}};
     const p=planReplacement('Apple\nApplePie\napple\nPear','Apple => Pear\nPear => WaterBottle',null);
     check('exact simultaneous',p.output,'Pear\nApplePie\napple\nWaterBottle');
     check('count',p.rows.length,2);check('chain warning',p.warnings.some(w=>w.includes('never chained')),true);
     check('duplicate rule',rejects(()=>parseRules('Apple => Pear\nApple => Banana')),true);
     check('invalid rule',rejects(()=>parseRules('Apple => bad name')),true);
     const x=planReplacement('<types><!--keep--><type name="Apple"><category name="Apple"/></type></types>','Apple => Pear',null);
     check('XML target only',x.output.includes('type name="Pear"')&&x.output.includes('category name="Apple"')&&x.output.includes('<!--keep-->'),true);
     check('unsupported root',rejects(()=>planReplacement('<variables/>','Apple => Pear',null)),true);
     check('malformed XML',rejects(()=>planReplacement('<types>','Apple => Pear',null)),true);
     check('JSON fields only',JSON.parse(planReplacement('{"classnames":[{"name":"Apple","note":"Apple"}]}','Apple => Pear',null).output).classnames[0].note,'Apple');
     check('case preserved',planReplacement('apple','Apple => Pear',null).output,'apple');
     check('collision warning',planReplacement('Apple\nPear','Apple => Pear',null).warnings.some(w=>w.includes('already exists')),true);
     check('no-op preserves text',planReplacement('<types />','Apple => Pear',null).output,'<types />');
    }finally{URL.revokeObjectURL(replacementUrl);URL.revokeObjectURL(replacementImportUrl);URL.revokeObjectURL(replacementRegistryUrl);}
    return [...classnameChecks,...globalChecks,...posChecks,...sbChecks,...utilityChecks,...visualChecks,...spawnAdvancedChecks,...spawnChecks,...ebChecks,...advancedChecks,...eventChecks,...bulkChecks,...typesChecks,...iconChecks,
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
   }finally{URL.revokeObjectURL(url);URL.revokeObjectURL(iconUrl);URL.revokeObjectURL(typesUrl);URL.revokeObjectURL(eventsUrl);URL.revokeObjectURL(spawnUrl);URL.revokeObjectURL(positionUrl);URL.revokeObjectURL(visualUrl);URL.revokeObjectURL(utilityUrl);}
  },{source,icons,types,events,spawn,visuals,utility,positionSource,globalsSource,classnameRegistry,classnameImport,classnameReplacement});
  for(const [label,actual,expected] of results)assert.equal(actual,expected,name+': '+label);
  console.log(name+': '+results.length+' real-browser assertions passed');
 }finally{await browser.close();}
}
