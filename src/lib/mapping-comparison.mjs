// Compare full JSON records, ignoring object-key order but preserving array order.
const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':v!==null&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
export function compareMappings(before,after){
 if(!Array.isArray(before)||!Array.isArray(after)||before.length>10000||after.length>10000)throw Error('Expected two validated placement arrays, up to 10,000 records each.');
 const left=before.map((r,i)=>({index:i,record:r,key:canonical(r)})),right=after.map((r,i)=>({index:i,record:r,key:canonical(r)}));
 const buckets=new Map();for(const r of right){if(!buckets.has(r.key))buckets.set(r.key,[]);buckets.get(r.key).push(r);}
 const used=new Set(),unmatched=[],unchanged=[];for(const l of left){const r=buckets.get(l.key)?.pop();if(r){used.add(r.index);unchanged.push({before:l.index,after:r.index,name:l.record.name});}else unmatched.push(l);}
 const remaining=right.filter(r=>!used.has(r.index)),modified=[],ambiguous=[];
 const group=(rows,key)=>{const m=new Map();for(const r of rows){const k=key(r.record);if(!m.has(k))m.set(k,[]);m.get(k).push(r);}return m;};
 const matchedLeft=new Set(),matchedRight=new Set();
 // A unique same-position pair is a possible replacement/rotation/metadata edit.
 // Then a unique same-name pair is a possible move. Neither proves identity.
 for(const [reason,key] of [['same position',r=>canonical(r.pos)],['same classname',r=>r.name]]){
 const a=group(unmatched.filter(r=>!matchedLeft.has(r.index)),key),b=group(remaining.filter(r=>!matchedRight.has(r.index)),key);
 for(const [k,ls] of a){const rs=b.get(k);if(!rs)continue;if(ls.length!==1||rs.length!==1){ambiguous.push({reason,key:k,before:ls.map(r=>r.index),after:rs.map(r=>r.index)});continue;}const l=ls[0],r=rs[0];matchedLeft.add(l.index);matchedRight.add(r.index);const fields=[...new Set([...Object.keys(l.record),...Object.keys(r.record)])].filter(k=>canonical(l.record[k])!==canonical(r.record[k]));modified.push({before:l.index,after:r.index,beforeName:l.record.name,afterName:r.record.name,reason,fields});}
 }
 const removed=unmatched.filter(r=>!matchedLeft.has(r.index)).map(r=>({index:r.index,name:r.record.name})),added=remaining.filter(r=>!matchedRight.has(r.index)).map(r=>({index:r.index,name:r.record.name}));
 return {original:before.length,updated:after.length,unchanged,modified,removed,added,ambiguous};
}
