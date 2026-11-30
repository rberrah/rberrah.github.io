import assert from 'node:assert/strict';
import {symbolicData,symbolicSearch,symbolicSelect,symbolicEvaluate,symbolicFit,symbolicTruth} from '../../portal/aih/src/symbolic.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
check('linear analytic fit',()=>{const w=symbolicFit([0,1,2,3].map(x=>({x,y:2+3*x})),[0]);assert.ok(Math.abs(w[0]-2)<1e-12&&Math.abs(w[1]-3)<1e-12)});
check('rank failure',()=>assert.throws(()=>symbolicFit([{x:1,y:2},{x:1,y:3}],[0]),/Rank deficient/));
for(const seed of [20261128,42,123])for(const law of ['saturation','quadratic','outside'])for(const noise of [0,.05,.2])check('search '+[seed,law,noise],()=>{const s=symbolicSearch({seed,law,noise});assert.equal(s.rows.length,56);assert.equal(new Set(Object.values(s.data).flat().map(r=>r.id)).size,520);assert.ok(s.rows.every(r=>Number.isFinite(r.trainRMSE)&&Number.isFinite(r.validationRMSE)&&!('testRMSE' in r)));assert.ok(s.pareto.every(a=>!s.rows.some(b=>b.complexity<=a.complexity&&b.validationRMSE<=a.validationRMSE&&(b.complexity<a.complexity||b.validationRMSE<a.validationRMSE))));const c=symbolicSelect(s);const v=symbolicEvaluate(s,c.id);assert.ok(Number.isFinite(v.testRMSE)&&Number.isFinite(v.extraRMSE));});
for(const law of ['saturation','quadratic'])check('noiseless recovery '+law,()=>{const s=symbolicSearch({law,noise:0}),c=symbolicSelect(s,.001),v=symbolicEvaluate(s,c.id);assert.ok(v.testRMSE<1e-10&&v.extraRMSE<1e-9);});
check('fixed partitions across training sizes',()=>{const a=symbolicData({n:20}),b=symbolicData({n:120});for(const k of ['test','extra','validation'])assert.deepEqual(a[k],b[k]);assert.deepEqual(a.train,b.train.slice(0,20));});
check('test labels cannot affect selection',()=>{const s=symbolicSearch(),a=symbolicSelect(s);s.data.test.forEach(r=>r.y+=100);s.data.extra.forEach(r=>r.y-=100);assert.equal(symbolicSelect(s).id,a.id);});
check('complexity penalty selects simpler expression',()=>{const s=symbolicSearch({law:'outside',noise:.2});assert.ok(symbolicSelect(s,.1).complexity<=symbolicSelect(s,0).complexity);});
check('invalid inputs',()=>{assert.throws(()=>symbolicData({law:'unknown'}));assert.throws(()=>symbolicSelect(symbolicSearch(),-1));assert.throws(()=>symbolicEvaluate(symbolicSearch(),'unknown'));assert.ok(Number.isNaN(symbolicTruth(1,'unknown')));});
console.log(count+' checks passed');
