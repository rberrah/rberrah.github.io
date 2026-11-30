import assert from 'node:assert/strict';
import {rmtData,rmtCovariance,rmtEigen,rmtReference,rmtExperiment,rmtNull} from '../../portal/aih/src/rmt.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
check('analytic eigenvalues',()=>{rmtEigen([[2,1],[1,2]]).forEach((v,i)=>near(v,[3,1][i]));rmtEigen([[4,0,0],[0,2,0],[0,0,1]]).forEach((v,i)=>near(v,[4,2,1][i]))});
check('sample covariance',()=>{const c=rmtCovariance([[1,2],[3,4],[5,6]]);c.flat().forEach(v=>near(v,4));});
check('MP rank-deficient reference',()=>{const r=rmtReference(11,20);near(r.q,2);near(r.zeroMass,.5);near(r.upper,(1+Math.sqrt(2))**2)});
for(const n of [12,40,120])for(const factors of [0,2,5])for(const loading of [.2,.6,.9])for(const seed of [20261128,42,123])check('spectrum '+[n,factors,loading,seed],()=>{const o={n,p:20,factors,loading,seed},r=rmtExperiment(o),C=rmtCovariance(rmtData(o));assert.equal(r.eigenvalues.length,20);assert.ok(r.eigenvalues.every((v,i,a)=>v>=-1e-9&&(i===0||v<=a[i-1])));near(r.eigenvalues.reduce((s,v)=>s+v,0),C.reduce((s,row,i)=>s+row[i],0));near(r.eigenvalues.reduce((s,v)=>s+v*v,0),C.flat().reduce((s,v)=>s+v*v,0));near(r.explained.reduce((s,v)=>s+v,0),1);assert.equal(r.zero,Math.max(0,20-(n-1)));assert.equal(r.above,r.eigenvalues.filter(v=>v>r.reference.upper).length)});
check('null repetition',()=>{const r=rmtNull({reps:8});assert.deepEqual(r,rmtNull({reps:8}));assert.equal(r.exceed,r.maxima.filter(v=>v>rmtReference(40,20).upper).length)});
check('invalid inputs',()=>{assert.throws(()=>rmtData({n:1}));assert.throws(()=>rmtEigen([[1,2],[0,1]]));assert.throws(()=>rmtNull({reps:0}));});
console.log(count+' checks passed');
