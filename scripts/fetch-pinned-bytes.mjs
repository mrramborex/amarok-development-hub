import {setTimeout as delay} from 'node:timers/promises';
export async function fetchPinnedBytes(url,label,{fetcher=fetch,sleep=delay}={}){
 for(let attempt=1;attempt<=4;attempt++){
  let response;
  try{response=await fetcher(url,{signal:AbortSignal.timeout(60000)});}
  catch(error){if(attempt===4||!['TypeError','TimeoutError','AbortError'].includes(error.name))throw error;console.warn(label+' transient transport failure; retry '+attempt+'/3');await sleep(1000*2**(attempt-1));continue;}
  if(response.ok)return Buffer.from(await response.arrayBuffer());
  if(attempt===4||![408,429,500,502,503,504].includes(response.status))throw Error('HTTP '+response.status);
  await response.body?.cancel();
  console.warn(label+' HTTP '+response.status+'; retry '+attempt+'/3');
  await sleep(1000*2**(attempt-1));
 }
}
