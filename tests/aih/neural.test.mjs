import assert from 'node:assert/strict';
import {neuralData,neuralInit,neuralForward,neuralLossGradient,neuralEvaluate,neuralCreate,neuralAdvance,neuralBaseline} from '../../portal/aih/src/neural.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
check('disjoint splits',()=>{const d=neuralData();assert.deepEqual([d.train.length,d.validation.length,d.test.length],[320,160,320]);assert.equal(new Set([...d.train,...d.validation,...d.test].map(r=>r.id)).size,800)});
check('forward analytic',()=>{const w=[1,2,0,3,-1,1,1,2,.5];const f=neuralForward(w,[1,2],'identity');assert.deepEqual(f.h,[5,2]);assert.equal(f.score,19.5)});
for(const activation of ['tanh','relu','identity'])for(const width of [2,4,8])for(const lambda of [0,.01])check('finite difference '+[activation,width,lambda],()=>{const w=neuralInit(width,42),rows=neuralData(42).train.slice(0,12),g=neuralLossGradient(w,rows,activation,lambda).g;for(let j=0;j<w.length;j++){const a=w.slice(),b=w.slice();a[j]+=1e-5;b[j]-=1e-5;const fd=(neuralLossGradient(a,rows,activation,lambda).loss-neuralLossGradient(b,rows,activation,lambda).loss)/2e-5;assert.ok(Math.abs(fd-g[j])<1e-6)}});
check('single step matches gradient',()=>{const s=neuralCreate(),w=s.w.slice(),g=neuralLossGradient(w,s.data.train,s.activation,s.lambda).g;neuralAdvance(s,1);assert.deepEqual(s.w,w.map((v,j)=>v-s.rate*g[j]));assert.equal(s.epoch,1)});
check('no test data used for fitting',()=>{const a=neuralCreate(),b=neuralCreate();b.data.test.forEach(r=>r.y=1-r.y);neuralAdvance(a,25);neuralAdvance(b,25);assert.deepEqual(a.w,b.w);assert.deepEqual(a.history,b.history)});
check('reproducible',()=>{const a=neuralCreate(),b=neuralCreate();neuralAdvance(a,25);neuralAdvance(b,25);assert.deepEqual(a.w,b.w)});
for(const seed of [20261128,42,123])for(const scenario of ['linear','interaction'])for(const activation of ['identity','tanh','relu'])check('training '+[seed,scenario,activation],()=>{const s=neuralCreate({seed,scenario,activation});neuralAdvance(s,200);assert.ok(s.history.at(-1).train<s.history[0].train);const r=neuralEvaluate(s.w,s.data.test,activation);assert.ok(r.auc>=0&&r.auc<=1&&r.brier>=0&&r.brier<=1);assert.ok(neuralBaseline(s,s.data.test).auc>=0)});
check('nonlinear illustrative improvement',()=>{const s=neuralCreate({width:8});neuralAdvance(s,1000);assert.ok(neuralEvaluate(s.w,s.data.test,s.activation).brier<neuralBaseline(s,s.data.test).brier)});
check('invalid budget',()=>assert.throws(()=>neuralAdvance(neuralCreate(),2001),RangeError));
console.log(count+' checks passed');
