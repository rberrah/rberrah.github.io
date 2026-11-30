import assert from 'node:assert/strict';
import {importanceData,importancePredict,permutationBrier,marginalShap,importanceExperiment} from '../../portal/aih/src/importance.mjs';
let n=0;function check(name,fn){fn();n++;console.log('PASS',name)}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
check('analytic additive Shapley',()=>{const r=marginalShap(x=>1+2*x[0]-x[1],[2,3,7],[[0,0,0],[2,2,2]]);near(r.base,2);r.phi.forEach((v,i)=>near(v,[2,-2,0][i]));near(r.prediction,2)});
check('interaction symmetry',()=>{const r=marginalShap(x=>x[0]*x[1],[2,2,0],[[0,0,0]]);near(r.phi[0],2);near(r.phi[1],2);near(r.phi[2],0)});
check('constant prediction',()=>{const r=permutationBrier([{x:[0,1,2],y:0},{x:[2,1,0],y:1}],()=>.5,[0,1]);near(r.mean,0)});
check('invalid inputs',()=>{assert.throws(()=>importanceData(42,1.1));assert.throws(()=>marginalShap(()=>0,[1],[]))});
for(const seed of [20261128,42,123])for(const rho of [0,.5,.95,1]){
 const a=importanceExperiment({seed,rho});
 check('split '+seed+'/'+rho,()=>{assert.equal(a.train.length,600);assert.equal(a.test.length,400);assert.equal(new Set([...a.train,...a.test].map(r=>r.id)).size,1000);assert.ok(a.summary.auc>=0&&a.summary.auc<=1)});
 check('permutation '+seed+'/'+rho,()=>{assert.equal(a.importance.length,4);for(const q of a.importance){assert.ok(q.min<=q.mean+1e-12&&q.mean<=q.max+1e-12);assert.ok(Number.isFinite(q.mean))}assert.deepEqual(a.importance[0],permutationBrier(a.test,x=>importancePredict(a.w,x),[0],seed+7));});
 check('local efficiency '+seed+'/'+rho,()=>{for(const r of a.test.slice(0,5)){const v=marginalShap(x=>importancePredict(a.w,x),r.x,a.background);near(v.base+v.phi.reduce((s,x)=>s+x,0),v.prediction);near(v.prediction,importancePredict(a.w,r.x));}});
 if(rho===1)check('identical proxies '+seed,()=>{near(a.w[1],a.w[2]);near(a.importance[0].mean,a.importance[1].mean);assert.ok(a.importance[3].mean>a.importance[0].mean)});
}
console.log(n+' checks passed');
