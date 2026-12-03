import assert from 'node:assert/strict';
import {regData,ridgeGradientTrace} from '../../portal/aih/src/regression.mjs';
import {ensembleData,ensembleTree,ensembleSplitSearch} from '../../portal/aih/src/ensemble.mjs';
import {rng} from '../../portal/aih/src/model.mjs';
import {neuralCreate,neuralAdvance,neuralBackpropProbe,neuralUpdateTrace,neuralForward} from '../../portal/aih/src/neural.mjs';
let count=0;const ck=(b,msg)=>{assert.ok(b,msg);count++},near=(a,b)=>Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(a),Math.abs(b));
for(const n of [16,40,100])for(const noise of [0,.5,1])for(const lambda of [0,.1,1])for(const rate of [.01,.2,1.8,3]){
 const {train}=regData({n,noise});const h=ridgeGradientTrace(train,{lambda,rate,steps:25,start:[-1,0]}).history;
 for(let k=0;k<h.length-1;k++){const a=h[k],b=h[k+1];for(let j=0;j<2;j++)ck(near(a.w[j]-rate*a.g[j],b.w[j]),'gradient step');}
}
for(const scenario of ['linear','interaction']){
 const {train}=ensembleData(20261128,scenario);
 for(const c of ensembleSplitSearch(train,[0,1],12,true).candidates){const n=c.nLeft+c.nRight,p=(c.nLeft*c.meanLeft+c.nRight*c.meanRight)/n,I=p*(1-p),children=(c.nLeft*c.meanLeft*(1-c.meanLeft)+c.nRight*c.meanRight*(1-c.meanRight))/n;ck(n===train.length,'partition');ck(near(I-children,c.gain/n),'impurity decomposition');}
}
for(const activation of ['identity','tanh','relu'])for(const width of [2,4,8])for(const lambda of [0,.001,.1]){
 const s=neuralCreate({activation,width,lambda}),x=[.5,-.3];for(const epoch of [0,1,25]){if(epoch)neuralAdvance(s,epoch);const before=s.w.slice(),f=neuralForward(s.w,x,activation),p=neuralBackpropProbe(s.w,x,1,activation),trace=neuralUpdateTrace(s);for(let j=0;j<width;j++){const row=trace.weights[4*j],z=s.w[4*j]*x[0]+s.w[4*j+1]*x[1]+s.w[4*j+2];ck(near(z,f.z[j]),'forward');ck(near(p.delta*s.w[4*j+3]*p.units[j].deriv*x[0],p.units[j].grad[0]),'backprop');ck(near(row.dataGradient+row.penalty,row.gradient),'gradient composition');ck(near(row.before+row.delta,row.after),'update');}ck(before.every((v,i)=>v===s.w[i]),'probe no mutation');}
}
console.log(count+' native assertions passed');
