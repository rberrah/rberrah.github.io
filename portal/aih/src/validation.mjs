import {rng,sigmoid,metrics} from './model.mjs';
export const VALIDATION_SEED=20261128;
export function wilson(k,n){
 if(!Number.isInteger(k)||!Number.isInteger(n)||k<0||k>n)throw new RangeError('Invalid count');
 if(!n)return null;
 const z=1.959963984540054,p=k/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
 return [k===0?0:Math.max(0,c-h),k===n?1:Math.min(1,c+h)];
}
export function validationData({seed=VALIDATION_SEED,n=600,shift=0,minority=.1,selected=false}={}){
 if(!Number.isInteger(seed)||!Number.isInteger(n)||n<1||n>5000||!Number.isFinite(shift)||Math.abs(shift)>3||!Number.isFinite(minority)||minority<0||minority>1)throw new RangeError('Invalid scenario');
 const r=rng(seed),population=Array.from({length:n},(_,id)=>{
  const g=+(r()<minority),x=2*r()-1,p=sigmoid(-2+2*x+.7*g),y=+(r()<sigmoid(-2+2*x+.7*g+shift)),u=r();
  return {id,g,x,p,y,retained:y===1||u<.25};
 });
 return {population,sample:population.filter(row=>!selected||row.retained)};
}
export function validationSummary(rows,threshold=.5){
 const n=rows.length;if(!n)return {n:0};
 const m=metrics(rows.map(r=>r.y),rows.map(r=>r.p),threshold),events=m.tp+m.fn;
 return {...m,n,events,accuracy:(m.tp+m.tn)/n,alwaysNegative:1-events/n,prevalenceCI:wilson(events,n),sensitivityCI:wilson(m.tp,events),ppvCI:wilson(m.tp,m.tp+m.fp)};
}
export function validationExperiment(options={}){
 const {population,sample}=validationData(options),threshold=options.threshold??.5;
 return {population:validationSummary(population,threshold),sample:validationSummary(sample,threshold),groups:[0,1].map(g=>validationSummary(sample.filter(r=>r.g===g),threshold))};
}
