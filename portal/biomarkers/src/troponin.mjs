// Synthetic concentration-equivalent release (ng/L/h), not fitted human kinetics or clinical decision support.
export function kinetics(p={}){
 const x={baseline:5,release:30,duration:4,halfLife:6,delay:1,interval:3,recovery:100,offset:0,...p};
 for(const [k,a,b] of [['baseline',0,40],['release',0,60],['duration',1,12],['halfLife',2,16],['delay',0,24],['interval',1,6],['recovery',50,120],['offset',0,30]])if(!Number.isFinite(x[k])||x[k]<a||x[k]>b)throw RangeError(k);
 const k=Math.LN2/x.halfLife;
 const at=t=>{if(!Number.isFinite(t)||t<0)throw RangeError('time');const extra=x.release/k*(-Math.expm1(-k*Math.min(t,x.duration)))*Math.exp(-k*Math.max(0,t-x.duration));const biological=x.baseline+extra;return {t,biological,measured:biological*x.recovery/100+x.offset}};
 const first=at(x.delay),second=at(x.delay+x.interval);
 return {p:x,first,second,delta:second.measured-first.measured,curve:Array.from({length:121},(_,i)=>at(i/4))};
}
export const study={"total":48282,"elevated":10360,"reclassified":1771,"contemporary":8589,"validation":{"n":720,"events":105},"implementation":{"n":1051,"events":131},"adjusted":{"or":1.1,"low":0.75,"high":1.61,"p":0.62},"adjudicationReported":{"type1":{"n":515,"roundedPercent":33},"injury":{"n":796,"roundedPercent":51},"note":"Percentages reported among reclassified cases with consensus index diagnosis; exact subgroup denominator not reconstructed."},"management":{"angiography":{"validation":29,"implementation":111},"newAntiplatelet":{"validation":64,"implementation":194},"stayMedianHours":{"validation":21,"implementation":51}},"longTerm":{"validation":{"n":720,"events":456},"implementation":{"n":1051,"events":567},"adjusted":{"hr":0.82,"low":0.72,"high":0.94}}};
export function evidence(s){
 const a=s.validation.events/s.validation.n,b=s.implementation.events/s.implementation.n;
 return {reclassified:s.reclassified/s.elevated,validation:a,implementation:b,riskDifference:b-a,crudeOR:(s.implementation.events/(s.implementation.n-s.implementation.events))/(s.validation.events/(s.validation.n-s.validation.events)),adjustedCrossesOne:s.adjusted.low<=1&&s.adjusted.high>=1};
}
