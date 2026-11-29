import {rng,fit,sigmoid,metrics} from './model.mjs';
export const IMP_SEED=20261128;
export function importanceData(seed=IMP_SEED,rho=.95){
 if(!Number.isInteger(seed)||!Number.isFinite(rho)||rho<0||rho>1)throw new RangeError('Invalid scenario');
 const r=rng(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r());
 const rows=Array.from({length:1000},(_,id)=>{const z=normal(),e=normal(),noise=normal();return {id,x:[z,rho*z+Math.sqrt(1-rho*rho)*e,noise],y:+(r()<sigmoid(-.5+2*z))};});
 return {train:rows.slice(0,600),test:rows.slice(600)};
}
const impMean=a=>a.reduce((s,v)=>s+v,0)/a.length;
export function importancePredict(w,x){return sigmoid(w[0]+x.reduce((s,v,i)=>s+v*w[i+1],0));}
export function permutationBrier(rows,predict,columns,seed=123,reps=20){
 if(!rows.length||!Number.isInteger(reps)||reps<1||!columns.length||columns.some(j=>!Number.isInteger(j)||j<0||j>=rows[0].x.length))throw new RangeError('Invalid permutation');
 const r=rng(seed),loss=(row,x)=>(predict(x)-row.y)**2,base=impMean(rows.map(row=>loss(row,row.x))),changes=[];
 for(let k=0;k<reps;k++){const ids=rows.map((_,i)=>i);for(let i=ids.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}changes.push(impMean(rows.map((row,i)=>{const x=row.x.slice();for(const j of columns)x[j]=rows[ids[i]].x[j];return loss(row,x);}))-base);}
 return {mean:impMean(changes),min:Math.min(...changes),max:Math.max(...changes)};
}
// Exact enumeration of a marginal empirical Shapley game, on probability scale.
export function marginalShap(predict,x,background){
 if(x.length!==3||!background.length||background.some(v=>v.length!==3))throw new RangeError('Expected three features');
 const values=Array.from({length:8},(_,mask)=>impMean(background.map(row=>predict(row.map((v,j)=>mask&(1<<j)?x[j]:v)))));
 const phi=x.map((_,j)=>values.reduce((s,v,mask)=>{if(mask&(1<<j))return s;const size=[0,1,2].filter(k=>mask&(1<<k)).length;return s+([1/3,1/6,1/3][size])*(values[mask|(1<<j)]-v);},0));
 return {base:values[0],phi,prediction:values[7]};
}
export function importanceExperiment({seed=IMP_SEED,rho=.95}={}){
 const {train,test}=importanceData(seed,rho),w=fit(train.map(r=>[1,...r.x]),train.map(r=>r.y)),predict=x=>importancePredict(w,x),p=test.map(r=>predict(r.x));
 return {train,test,w,summary:metrics(test.map(r=>r.y),p),importance:[[0],[1],[2],[0,1]].map(cols=>permutationBrier(test,predict,cols,seed+7)),background:train.map(r=>r.x)};
}
