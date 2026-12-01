// Retry only explicit transient upstream HTTP statuses. Do not retry failed assertions, 4xx or arbitrary exceptions.
// A persistent failure is returned to the existing strict caller check.
export async function withTransientHttpRetry(request,{url,pause=ms=>new Promise(resolve=>setTimeout(resolve,ms)),report=event=>console.log('AUDIT_HTTP_RETRY '+JSON.stringify(event))}={}){
 const delays=[750,2250];
 for(let attempt=0;;attempt++){
  const response=await request();
  const status=typeof response?.status==='function'?response.status():response?.status;
  if(![502,503,504].includes(status)||attempt>=delays.length)return response;
  report({url,status,attempt:attempt+1,nextAttempt:attempt+2,delayMs:delays[attempt]});
  await pause(delays[attempt]);
 }
}
