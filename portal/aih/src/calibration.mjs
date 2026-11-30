import {rng,logit,sigmoid,auc,metrics,bins} from './model.mjs';
import {validationData,VALIDATION_SEED,wilson} from './validation.mjs';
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

// Known mechanism, available only because the data generator is known.
// Outcome-dependent inclusion odds ratio is 1/.25 = 4.
export function calibrationOracle(p,{scale=1,shift=0,selected=false}={}){
 return sigmoid(logit(p)/scale+shift+(selected?Math.log(4):0));
}
export function calibrationReliability(rows,count=5){
 if(!Number.isInteger(count)||count<2||count>20)throw RangeError('bins');
 const out=Array.from({length:count},(_,i)=>({lo:i/count,hi:(i+1)/count,n:0,k:0,sum:0}));
 for(const row of rows){const b=out[Math.min(count-1,Math.floor(row.p*count))];b.n++;b.k+=row.y;b.sum+=row.p;}
 return out.map(({sum,...b})=>({...b,p:b.n?sum/b.n:null,y:b.n?b.k/b.n:null,ci:wilson(b.k,b.n)}));
}
export function calibrationPairedScale(rows,reference,{seed=VALIDATION_SEED+91,reps=400}={}){
 if(!rows.length||rows.length!==reference.length||rows.some((v,i)=>v.id!==reference[i].id||v.y!==reference[i].y)||!Number.isInteger(reps)||reps<20||reps>2000)throw RangeError('paired data');
 const n=rows.length,d=rows.map((v,i)=>(v.p-v.y)**2-(reference[i].p-v.y)**2),r=rng(seed);
 const values=Array.from({length:reps},()=>{let sum=0;for(let i=0;i<n;i++)sum+=d[Math.floor(r()*n)];return sum/n;});
 return {delta:d.reduce((s,v)=>s+v,0)/n,ci:[calQuantile(values,.025),calQuantile(values,.975)],values};
}
// Repeated independent evaluation cohorts from the same known mechanism.
// This quantifies sampling variability, not uncertainty in the fixed model parameters.
export function calibrationRepeated(options={},reps=80){
 if(!Number.isInteger(reps)||reps<20||reps>200)throw RangeError('repetitions');
 const values=Array.from({length:reps},(_,i)=>{
 const rows=calibrationRows({...options,seed:(options.seed??VALIDATION_SEED)+10007*(i+1)});
 if(!rows.length)return null;
 const s=metrics(rows.map(v=>v.y),rows.map(v=>v.p));return {n:rows.length,auc:s.auc,brier:s.brier};
 }).filter(Boolean);
 return {values,reps,valid:values.length};
}
export function calibrationWorkshop(options={}){
 const rows=calibrationRows(options),ref=calibrationRows({...options,scale:1}),y=rows.map(v=>v.y),p=rows.map(v=>v.p),raw=ref.map(v=>v.p);
 if(!rows.length)return null;
 return {rows,ref,summary:metrics(y,p),reference:metrics(y,raw),fit:calibrationFit(rows),reliability:calibrationReliability(rows,options.count??5),
 paired:calibrationPairedScale(rows,ref,{seed:(options.seed??VALIDATION_SEED)+91,reps:options.reps??400}),intervals:calibrationBootstrap(rows,{seed:(options.seed??VALIDATION_SEED)+101,reps:options.reps??400})};
}
