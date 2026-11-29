// Educational binormal model. Arbitrary units; higher values indicate target condition.
export const defaults = Object.freeze({threshold:1, prevalence:0.1, separation:2, sd0:1, sd1:1});
export const seed = 42;
export const pdf = (x,mu,s) => Math.exp(-0.5*((x-mu)/s)**2)/(s*Math.sqrt(2*Math.PI));
export function cdf(x) {
  // Abramowitz-Stegun 26.2.17; absolute error < 7.5e-8.
  if(x===0)return 0.5;
  if(x===Infinity)return 1;
  if(x===-Infinity)return 0;
  const z=Math.abs(x), t=1/(1+0.2316419*z);
  const tail=pdf(z,0,1)*t*(0.31938153+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
  return x>0?1-tail:tail;
}
export function metrics({threshold,prevalence,separation,sd0,sd1}) {
  if(![threshold,prevalence,separation,sd0,sd1].every(Number.isFinite)||prevalence<0||prevalence>1||sd0<=0||sd1<=0)throw new RangeError('Invalid parameters');
  const se=cdf((separation-threshold)/sd1), sp=cdf(threshold/sd0);
  const tp=prevalence*se, fn=prevalence*(1-se), tn=(1-prevalence)*sp, fp=(1-prevalence)*(1-sp);
  const ratio=(a,b)=>b>0?a/b:null;
  return {se,sp,tp,fn,tn,fp,ppv:ratio(tp,tp+fp),npv:ratio(tn,tn+fn),auc:cdf(separation/Math.hypot(sd0,sd1))};
}
export function roc(p) {
  const lo=Math.min(-8*p.sd0,p.separation-8*p.sd1), hi=Math.max(8*p.sd0,p.separation+8*p.sd1);
  return [[0,0],...Array.from({length:301},(_,i)=>{const m=metrics({...p,threshold:hi-(hi-lo)*i/300});return [1-m.sp,m.se]}),[1,1]];
}
export function sample(p,n=1000,initialSeed=seed) {
  metrics(p);
  if(!Number.isInteger(n)||n<1||n>100000||!Number.isInteger(initialSeed))throw new RangeError('Invalid sample');
  let state=initialSeed>>>0;
  const u=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)+0.5)/4294967296;
  return Array.from({length:n},(_,i)=>{const d=+(u()<p.prevalence), z=Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());const x=d?p.separation+p.sd1*z:p.sd0*z;return {id:i+1,d,x,positive:+(x>=p.threshold)}});
}
