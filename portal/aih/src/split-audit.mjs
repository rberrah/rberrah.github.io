import {rng,sigmoid,fit,metrics} from './model.mjs';
export const SPLIT_SEED=20261128;
const splitMean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const splitPredict=(w,x)=>sigmoid(w.reduce((s,v,i)=>s+v*x[i],0));
function splitShuffle(rows,seed){const a=rows.slice(),r=rng(seed);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function temporalData({seed=SPLIT_SEED,drift=1}={}){
 if(!Number.isInteger(seed)||!Number.isFinite(drift)||drift<0||drift>2)throw new RangeError('Invalid temporal scenario');
 const r=rng(seed),make=(n,start,era)=>Array.from({length:n},(_,i)=>{const x=2*r()-1,z=2*r()-1,late=+(era>0);return {id:start+i,era,x,z,y:+(r()<sigmoid(-1+1.8*x+.7*z+late*drift*(1-2*x)))};});
 return {early:make(800,0,0),recent:make(800,800,1),future:make(600,1600,2)};
}
export function temporalAudit(options={}){
 const {early,recent,future}=temporalData(options),mixed=splitShuffle([...early,...recent],(options.seed??SPLIT_SEED)+211);
 function run(train,validation){const features=r=>[1,r.x,r.z],w=fit(train.map(features),train.map(r=>r.y)),evaluate=rows=>metrics(rows.map(r=>r.y),rows.map(r=>splitPredict(w,features(r))));return {train,validation,coefficients:w,internal:evaluate(validation),future:evaluate(future),recentTrain:train.filter(r=>r.era===1).length,recentValidation:validation.filter(r=>r.era===1).length};}
 return {chronological:run(early.slice(0,600),early.slice(600)),mixed:run(mixed.slice(0,600),mixed.slice(600,800)),future};
}
export function missingData({seed=SPLIT_SEED,shift=1,mechanism='mar',rate=.4}={}){
 if(!Number.isInteger(seed)||!Number.isFinite(shift)||shift<0||shift>2||!['mcar','mar'].includes(mechanism)||!Number.isFinite(rate)||rate<0||rate>.8)throw new RangeError('Invalid missingness scenario');
 const r=rng(seed),make=(n,start,delta)=>Array.from({length:n},(_,i)=>{const x=2*r()-1+delta,z=2*r()-1,y=+(r()<sigmoid(-.8+1.6*x+.7*z)),prob=mechanism==='mcar'?rate:rate*(z>0?1.5:.5),missing=r()<Math.min(1,prob);return {id:start+i,x:missing?null:x,z,y};});
 return {train:make(600,0,0),test:make(400,600,shift)};
}
export function observedMean(rows){const x=rows.filter(r=>r.x!==null).map(r=>r.x);if(!x.length)throw new RangeError('No observed x');return splitMean(x);}
export function missingAudit(options={}){
 const {train,test}=missingData(options),indicator=options.indicator??false;
 const run=mean=>{const f=r=>[1,r.x??mean,r.z,...(indicator?[+(r.x===null)]:[])],w=fit(train.map(f),train.map(r=>r.y)),p=test.map(r=>splitPredict(w,f(r)));return {mean,coefficients:w,p,test:metrics(test.map(r=>r.y),p)};};
 return {train,test,trainOnly:run(observedMean(train)),pooled:run(observedMean([...train,...test])),observedTestMean:observedMean(test),trainMissing:train.filter(r=>r.x===null).length,testMissing:test.filter(r=>r.x===null).length};
}
