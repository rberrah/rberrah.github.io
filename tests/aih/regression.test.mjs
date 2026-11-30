import assert from 'node:assert/strict';
import {truth,regBasis,regData,ridgeFit,regPredict,regRMSE,regressionExperiment} from '../../portal/aih/src/regression.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
check('basis',()=>assert.deepEqual(regBasis(.5,3),[1,.5,-.5,-1]));
check('RMSE fixture',()=>assert.equal(regRMSE([{x:0,y:0},{x:1,y:2}],()=>1),1));
check('reproducible',()=>assert.deepEqual(regressionExperiment(),regressionExperiment()));
check('independent test IDs',()=>{let {train,test}=regData();assert.ok(test.every(t=>!train.some(r=>r.id===t.id)));});
check('same test when train size changes',()=>assert.deepEqual(regData({n:16}).test,regData({n:64}).test));
check('nested training samples',()=>assert.deepEqual(regData({n:16}).train,regData({n:64}).train.slice(0,16)));
check('noiseless quadratic recovery',()=>{const r=regressionExperiment({noise:0,degree:2});assert.ok(r.testRMSE<1e-10);assert.ok(r.curve.every(p=>Math.abs(p.y-truth(p.x))<1e-10));});
check('intercept not penalized',()=>{const rows=Array.from({length:20},(_,i)=>({x:-1+2*i/19,y:3}));assert.ok(ridgeFit(rows,3,100).every((v,i)=>Math.abs(v-(i?0:3))<1e-10));});
check('invalid inputs',()=>{assert.throws(()=>regData({n:2}),RangeError);assert.throws(()=>ridgeFit(regData().train,11,0),RangeError);assert.throws(()=>ridgeFit(regData().train,2,-1),RangeError);});
for(const seed of [20261128,42,123]){
 const plain=regressionExperiment({seed,degree:10}),ridge=regressionExperiment({seed,degree:10,lambda:.1});
 check('ridge shrinks norm '+seed,()=>assert.ok(ridge.norm<plain.norm));
 for(const n of [16,64])for(const degree of [1,2,6,10])for(const lambda of [0,.001,.1,1])check('finite independent predictions '+[seed,n,degree,lambda].join('/'),()=>{const r=regressionExperiment({seed,n,degree,lambda});assert.ok([r.trainRMSE,r.testRMSE,r.baselineRMSE,r.norm].every(Number.isFinite));assert.ok(r.curve.every(p=>Number.isFinite(p.y)));assert.equal(r.train.length,n);assert.equal(r.test.length,500);});
}
console.log(count+' checks passed');
