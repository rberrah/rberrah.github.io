import {rng,sigmoid,fit,metrics} from './model.mjs';
export const NN_SEED=20261128;
export function neuralData(seed=NN_SEED,scenario='interaction'){
 if(!Number.isInteger(seed)||!['linear','interaction'].includes(scenario))throw new RangeError('Invalid data settings');
 const r=rng(seed),rows=Array.from({length:800},(_,id)=>{const x=[2*r()-1,2*r()-1],z=scenario==='linear'?-.3+3*x[0]+2*x[1]:-.3+8*x[0]*x[1];return {id,x,y:+(r()<sigmoid(z))};});
 return {train:rows.slice(0,320),validation:rows.slice(320,480),test:rows.slice(480)};
}
const nnAct=(z,a)=>a==='relu'?Math.max(0,z):a==='identity'?z:Math.tanh(z);
const nnDerivative=(z,h,a)=>a==='relu'?+(z>0):a==='identity'?1:1-h*h;
export function neuralInit(width=4,seed=NN_SEED){
 if(![2,4,8].includes(width)||!Number.isInteger(seed))throw new RangeError('Invalid architecture');
 const r=rng(seed+137);return Array.from({length:4*width+1},(_,i)=>i===4*width?0:(2*r()-1)*.8);
}
export function neuralForward(w,x,activation='tanh'){
 const width=(w.length-1)/4;if(!Number.isInteger(width)||!['tanh','relu','identity'].includes(activation))throw new RangeError('Invalid network');
 const z=Array.from({length:width},(_,j)=>w[4*j]*x[0]+w[4*j+1]*x[1]+w[4*j+2]),h=z.map(v=>nnAct(v,activation));
 const score=h.reduce((s,v,j)=>s+v*w[4*j+3],w[w.length-1]);return {z,h,score,p:sigmoid(score)};
}
const nnBce=(z,y)=>Math.max(z,0)-y*z+Math.log1p(Math.exp(-Math.abs(z)));
export function neuralLossGradient(w,rows,activation='tanh',lambda=0){
 if(!rows.length||!Number.isFinite(lambda)||lambda<0)throw new RangeError('Invalid loss settings');
 const g=w.map(()=>0),width=(w.length-1)/4;let loss=0;
 for(const row of rows){const f=neuralForward(w,row.x,activation),e=f.p-row.y;loss+=nnBce(f.score,row.y)/rows.length;g[g.length-1]+=e/rows.length;
  for(let j=0;j<width;j++){const d=e*w[4*j+3]*nnDerivative(f.z[j],f.h[j],activation)/rows.length;g[4*j]+=d*row.x[0];g[4*j+1]+=d*row.x[1];g[4*j+2]+=d;g[4*j+3]+=e*f.h[j]/rows.length;}}
 for(let j=0;j<w.length-1;j++)if(j%4!==2){loss+=lambda*w[j]**2/2;g[j]+=lambda*w[j];}
 return {loss,g};
}
export function neuralEvaluate(w,rows,activation){const f=rows.map(r=>neuralForward(w,r.x,activation)),y=rows.map(r=>r.y),p=f.map(v=>v.p);return {...metrics(y,p),loss:f.reduce((s,v,i)=>s+nnBce(v.score,y[i]),0)/rows.length};}
export function neuralCreate({seed=NN_SEED,scenario='interaction',width=4,activation='tanh',rate=.3,lambda=.001}={}){
 if(![.03,.3,1].includes(rate)||![0,.001,.01,.1].includes(lambda)||!['tanh','relu','identity'].includes(activation))throw new RangeError('Invalid hyperparameters');
 const data=neuralData(seed,scenario),w=neuralInit(width,seed),baseline=fit(data.train.map(r=>[1,...r.x]),data.train.map(r=>r.y));
 const state={data,w,baseline,seed,scenario,width,activation,rate,lambda,epoch:0,history:[]};neuralRecord(state);return state;
}
function neuralRecord(s){s.history.push({epoch:s.epoch,train:neuralEvaluate(s.w,s.data.train,s.activation).loss,validation:neuralEvaluate(s.w,s.data.validation,s.activation).loss});}
export function neuralAdvance(s,steps){
 if(!Number.isInteger(steps)||steps<1||s.epoch+steps>2000)throw new RangeError('Invalid training budget');
 for(let k=0;k<steps;k++){const before=s.w;const {g,loss}=neuralLossGradient(before,s.data.train,s.activation,s.lambda);const next=before.map((v,j)=>v-s.rate*g[j]);if(!next.every(Number.isFinite))throw new Error('Nonfinite update');if(k===steps-1)s.lastUpdate={epoch:s.epoch+1,before:before.slice(),after:next.slice(),gradient:g.slice(),lossBefore:loss};s.w=next;s.epoch++;if(s.epoch%25===0||k===steps-1)neuralRecord(s);}return s;
}
export function neuralBaseline(s,rows){const p=rows.map(r=>sigmoid(s.baseline[0]+s.baseline[1]*r.x[0]+s.baseline[2]*r.x[1]));return metrics(rows.map(r=>r.y),p);}

// Single observation, unpenalized BCE. The actual optimizer uses the mean over train + L2.
export function neuralBackpropProbe(w,x,y,activation='tanh'){
 if(![0,1].includes(y)||x.length!==2||!x.every(Number.isFinite))throw RangeError('Invalid probe');
 const f=neuralForward(w,x,activation),delta=f.p-y;
 return {...f,y,delta,loss:nnBce(f.score,y),units:f.h.map((h,j)=>{const deriv=nnDerivative(f.z[j],h,activation),hiddenDelta=delta*w[4*j+3]*deriv;return {j,h,z:f.z[j],deriv,hiddenDelta,grad:[hiddenDelta*x[0],hiddenDelta*x[1],hiddenDelta,delta*h]};}),gradient:neuralLossGradient(w,[{x,y}],activation,0).g};
}

/** Trace the last actual full-batch update, or preview the first without mutating state. */
export function neuralUpdateTrace(s){
 const actual=s.lastUpdate!=null,before=actual?s.lastUpdate.before:s.w;
 const base=neuralLossGradient(before,s.data.train,s.activation,0);
 const total=actual?s.lastUpdate.gradient:neuralLossGradient(before,s.data.train,s.activation,s.lambda).g;
 const after=actual?s.lastUpdate.after:before.map((v,j)=>v-s.rate*total[j]);
 const lossBefore=actual?s.lastUpdate.lossBefore:neuralLossGradient(before,s.data.train,s.activation,s.lambda).loss;
 const lossAfter=neuralLossGradient(after,s.data.train,s.activation,s.lambda).loss;
 const weights=before.map((v,j)=>({j,before:v,dataGradient:base.g[j],penalty: j===before.length-1||j%4===2?0:s.lambda*v,gradient:total[j],delta:after[j]-v,after:after[j]}));
 return {actual,epoch:actual?s.lastUpdate.epoch:s.epoch+1,lossBefore,lossAfter,weights};
}
