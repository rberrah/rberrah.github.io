import assert from 'node:assert/strict';
import {withTransientHttpRetry} from './live-audit-http.mjs';
async function runTests(check){
 const cases=[
 {statuses:[200],seen:[200],retries:[],expected:200},
 {statuses:[503,200],seen:[503,200],retries:[503],expected:200},
 {statuses:[502,504,200],seen:[502,504,200],retries:[502,504],expected:200},
 {statuses:[503,503,503,200],seen:[503,503,503],retries:[503,503],expected:503},
 {statuses:[404,200],seen:[404],retries:[],expected:404},
 {statuses:[403,200],seen:[403],retries:[],expected:403},
 {statuses:[500,200],seen:[500],retries:[],expected:500},
 {statuses:[null,200],seen:[null],retries:[],expected:null}
 ];
 for(const shape of ['fetch','browser'])for(const c of cases){
  let seen=[],events=[],waits=[];
  const result=await withTransientHttpRetry(async()=>{const status=c.statuses[seen.length];seen.push(status);return status===null?null:shape==='browser'?{status:()=>status}:{status};},{url:'https://example.test/route',pause:async ms=>waits.push(ms),report:e=>events.push(e)});
  const status=typeof result?.status==='function'?result.status():result?.status??null;
  check(status,c.expected);check(seen,c.seen);check(events.map(e=>e.status),c.retries);check(waits,[750,2250].slice(0,c.retries.length));check(events.map(e=>e.nextAttempt),[2,3].slice(0,c.retries.length));
 }
 let count=0,error=new Error('unexpected network exception');let caught;
 try{await withTransientHttpRetry(async()=>{count++;throw error},{pause:async()=>{},report:()=>{}})}catch(e){caught=e}
 check(caught===error,true);check(count,1);
}
await runTests((a,b)=>assert.deepEqual(a,b));
console.log('Live audit HTTP retry contract passed');
