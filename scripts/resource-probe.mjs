// Read-only bounded availability probes. Redirects are not followed.
export function rotatingSample(urls,limit=96,now=Date.now()){
 const sorted=[...new Set(urls)].sort();if(!sorted.length)return [];
 const n=Math.min(limit,sorted.length),week=Math.floor(now/604800000),offset=(week*n)%sorted.length;
 return Array.from({length:n},(_,i)=>sorted[(offset+i)%sorted.length]);
}
export async function probe(url,{image=false,fetcher=fetch}={}){
 const valid=res=>res.ok&&(!image||/^image\//i.test(res.headers.get('content-type')||''));
 const request=async method=>{
  const res=await fetcher(url,{method,redirect:'manual',signal:AbortSignal.timeout(8000),headers:method==='GET'?{'Range':'bytes=0-1023'}:{}});
  const result={status:res.status,ok:valid(res),type:res.headers.get('content-type')};
  await res.body?.cancel().catch(()=>{});return result;
 };
 try{
  const head=await request('HEAD');
  if(head.ok)return {state:'available',method:'HEAD',status:head.status};
  if(head.status===429||head.status>=500)return {state:'transient',status:head.status};
  const get=await request('GET');
  if(get.ok)return {state:'available',method:'GET',status:get.status};
  return {state:[404,410].includes(get.status)?'missing':get.status===429||get.status>=500?'transient':'unverified',status:get.status,type:get.type};
 }catch(e){return {state:'transient',reason:String(e.message)};}
}
export async function pool(items,fn,concurrency=4){
 const out=new Array(items.length);let next=0;
 await Promise.all(Array.from({length:Math.min(concurrency,items.length)},async()=>{while(next<items.length){const i=next++;out[i]=await fn(items[i]);}}));return out;
}
