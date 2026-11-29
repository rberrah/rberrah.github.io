import {rng,logit,sigmoid,auc,metrics,bins} from './model.mjs';
import {validationData,VALIDATION_SEED} from './validation.mjs';
export function calibrationRows(options={}){
 const scale=options.scale??1;if(!Number.isFinite(scale)||scale<=0||scale>4)throw new RangeError('Invalid scale');
 return validationData(options).sample.map(r=>({...r,p:sigmoid(scale*logit(r.p))}));
}
// Diagnostics of a frozen score, not recalibration of its test predictions.
export function calibrationFit(rows){
 const n=rows.length,events=rows.reduce((s,r)=>s+r.y,0),x=rows.map(r=>logit(r.p));
 if(!events||events===n)return {offset:null,intercept:null,slope:null,status:'one-class'};
 let lo=-100,hi=100;
 for(let k=0;k<80;k++){const a=(lo+hi)/2;if(x.reduce((s,v)=>s+sigmoid(a+v),0)>events)hi=a;else lo=a;}
 const offset=(lo+hi)/2;
 const pos=x.filter((_,i)=>rows[i].y),neg=x.filter((_,i)=>!rows[i].y);
 if(Math.max(...x)-Math.min(...x)<1e-10)return {offset,intercept:null,slope:null,status:'constant'};
 if(Math.min(...pos)>=Math.max(...neg)||Math.max(...pos)<=Math.min(...neg))return {offset,intercept:null,slope:null,status:'separation'};
 let a=logit(events/n),b=0;
 for(let k=0;k<80;k++){
  let g0=0,g1=0,h00=0,h01=0,h11=0;
  for(let i=0;i<n;i++){const p=sigmoid(a+b*x[i]),w=p*(1-p),e=rows[i].y-p;g0+=e;g1+=e*x[i];h00+=w;h01+=w*x[i];h11+=w*x[i]*x[i];}
  if(Math.max(Math.abs(g0),Math.abs(g1))<1e-8)return {offset,intercept:a,slope:b,status:'ok'};
  const det=h00*h11-h01*h01;if(det<1e-12)break;
  const da=(h11*g0-h01*g1)/det,db=(h00*g1-h01*g0)/det;
  // Bound the Newton step in logit parameter space to avoid overshoot.
  const step=Math.min(1,2/Math.max(Math.abs(da),Math.abs(db)));a+=step*da;b+=step*db;
 }
 return {offset,intercept:null,slope:null,status:'nonconvergence'};
}
export function calQuantile(values,p){const a=values.slice().sort((x,y)=>x-y);if(!a.length)return null;const t=(a.length-1)*p,i=Math.floor(t);return a[i]+(a[Math.min(i+1,a.length-1)]-a[i])*(t-i);}
export function calibrationBootstrap(rows,{seed=VALIDATION_SEED,reps=400}={}){
 if(!Number.isInteger(reps)||reps<20||reps>2000)throw new RangeError('Invalid bootstrap count');
 const r=rng(seed),aucs=[],briers=[],n=rows.length;
 if(!n)return {auc:null,brier:null,validAuc:0,reps};
 for(let k=0;k<reps;k++){const sample=Array.from({length:n},()=>rows[Math.floor(r()*n)]),y=sample.map(v=>v.y),p=sample.map(v=>v.p),a=auc(y,p);if(a!==null)aucs.push(a);briers.push(p.reduce((s,v,i)=>s+(v-y[i])**2,0)/n);}
 const interval=v=>[calQuantile(v,.025),calQuantile(v,.975)];
 return {auc:aucs.length>=.95*reps?interval(aucs):null,brier:interval(briers),validAuc:aucs.length,reps};
}
export function calibrationAudit(options={}){
 const rows=calibrationRows(options),y=rows.map(r=>r.y),p=rows.map(r=>r.p);
 return {rows,summary:metrics(y,p),fit:calibrationFit(rows),bins:bins(y,p,5),intervals:calibrationBootstrap(rows,{seed:(options.seed??VALIDATION_SEED)+101,reps:options.reps??400})};
}
