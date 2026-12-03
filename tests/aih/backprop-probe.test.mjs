import assert from 'node:assert/strict';
import {neuralInit,neuralBackpropProbe,neuralLossGradient,neuralForward,neuralCreate,neuralAdvance,neuralUpdateTrace} from '../../portal/aih/src/neural.mjs';
let n=0;const ck=v=>{assert.ok(v);n++};
for(const activation of ['identity','tanh','relu'])for(const y of [0,1]){
 const w=neuralInit(4),x=[.4,-.7],r=neuralBackpropProbe(w,x,y,activation),expected=neuralLossGradient(w,[{x,y}],activation,0);
 ck(r.delta===r.p-y);ck(r.loss===expected.loss);ck(r.gradient.every((v,i)=>Math.abs(v-expected.g[i])<1e-12));ck(r.units.every(u=>u.grad.every((v,i)=>Math.abs(v-r.gradient[4*u.j+i])<1e-12)));
 const j=0,a=w.slice(),b=w.slice();a[j]+=1e-5;b[j]-=1e-5;ck(Math.abs((neuralBackpropProbe(a,x,y,activation).loss-neuralBackpropProbe(b,x,y,activation).loss)/2e-5-r.gradient[j])<1e-7);
 ck(neuralForward(w,x,activation).p===r.p);
}
console.log(n+' backprop checks passed');

for(const activation of ['identity','tanh','relu'])for(const width of [2,4,8])for(const lambda of [0,.001,.1])for(const rate of [.03,.3,1]){
 const s=neuralCreate({activation,width,lambda,rate}),before=s.w.slice(),preview=neuralUpdateTrace(s);
 ck(!preview.actual);ck(s.w.every((w,j)=>w===before[j]));
 neuralAdvance(s,1);const actual=neuralUpdateTrace(s);
 ck(actual.actual&&actual.epoch===1);
 for(const row of actual.weights){ck(row.after===s.w[row.j]);ck(row.before===before[row.j]);ck(row.after===preview.weights[row.j].after);ck(Math.abs(row.gradient-row.dataGradient-row.penalty)<1e-12);ck(Math.abs(row.delta+rate*row.gradient)<1e-12);}
 neuralAdvance(s,5);const last=neuralUpdateTrace(s);ck(last.epoch===6);ck(last.weights.every(row=>row.after===s.w[row.j]));
}
console.log(n+' cumulative gradient and update checks passed');
