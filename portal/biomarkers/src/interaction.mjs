// M05: independent Bernoulli outcomes in four fixed, balanced randomized cells.
export const interactionDefaults=Object.freeze({p0:20,p1:40,rr0:.5,rr1:.5,n:100,seed:42});
export const interactionPresets=Object.freeze({relative:{p0:20,p1:40,rr0:.5,rr1:.5},absolute:{p0:20,p1:40,rr0:.5,rr1:.75},qualitative:{p0:30,p1:30,rr0:.5,rr1:1.25},null:{p0:30,p1:30,rr0:1,rr1:1}});
export function trial(p){
 for(const k of ['p0','p1'])if(!Number.isFinite(p[k])||p[k]<5||p[k]>60)throw new RangeError(k);
 for(const k of ['rr0','rr1'])if(!Number.isFinite(p[k])||p[k]<.25||p[k]>1.5)throw new RangeError(k);
 if(!Number.isInteger(p.n)||p.n<20||p.n>2000||!Number.isInteger(p.seed)||p.seed<1||p.seed>2147483647)throw new RangeError('design');
 const probs=[p.p0/100,p.p0*p.rr0/100,p.p1/100,p.p1*p.rr1/100];
 const cells=probs.map((risk,i)=>{let state=(p.seed+Math.imul(i+1,2654435761))>>>0,k=0;for(let j=0;j<p.n;j++){state=(Math.imul(state,1664525)+1013904223)>>>0;if(state/4294967296<risk)k++}return {marker:i>>1,treatment:i%2,risk,k,n:p.n,observed:k/p.n}});
 const summary=a=>{const [c0,t0,c1,t1]=a;const rd0=t0-c0,rd1=t1-c1,rr0=c0>0?t0/c0:null,rr1=c1>0?t1/c1:null;return {rd0,rd1,delta:rd1-rd0,rr0,rr1,ratio:rr0>0&&rr1!==null?rr1/rr0:null,baseline:c1-c0}};
 const truth=summary(probs),obs=summary(cells.map(c=>c.observed));
 // Descriptive normal approximation; suppress when any event/non-event count < 5.
 const adequate=cells.every(c=>c.k>=5&&c.n-c.k>=5);
 const se=Math.sqrt(cells.reduce((s,c)=>s+c.observed*(1-c.observed)/c.n,0));
 const logSE=adequate?Math.sqrt(cells.reduce((s,c)=>s+1/c.k-1/c.n,0)):null;
 return {cells,truth,obs,rdCI:adequate?[obs.delta-1.96*se,obs.delta+1.96*se]:null,rrCI:adequate?[Math.exp(Math.log(obs.ratio)-1.96*logSE),Math.exp(Math.log(obs.ratio)+1.96*logSE)]:null};
}
