import assert from 'node:assert/strict';
import {temporalData,temporalAudit,missingData,missingAudit,observedMean} from '../../portal/aih/src/split-audit.mjs';
import {fit,sigmoid,metrics} from '../../portal/aih/src/model.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
check('observed mean ignores missing',()=>assert.equal(observedMean([{x:1},{x:null},{x:3}]),2));
check('empty mean rejected',()=>assert.throws(()=>observedMean([{x:null}]),RangeError));
check('invalid inputs',()=>{assert.throws(()=>temporalData({drift:3}),RangeError);assert.throws(()=>missingData({mechanism:'invalid'}),RangeError);});
check('determinism',()=>assert.deepEqual(temporalData(),temporalData()));
for(const seed of [20261128,42,123])for(const drift of [0,1,2]){
 const r=temporalAudit({seed,drift});
 check('equal partition and chronological integrity '+[seed,drift],()=>{for(const m of [r.chronological,r.mixed]){assert.deepEqual([m.train.length,m.validation.length,r.future.length],[600,200,600]);assert.equal(new Set([...m.train,...m.validation,...r.future].map(v=>v.id)).size,1400);assert.ok(r.future.every(v=>v.era===2));}assert.equal(r.chronological.recentTrain,0);assert.equal(r.chronological.recentValidation,0);assert.ok(r.mixed.recentTrain>0&&r.mixed.recentValidation>0);});
 check('same future scoring '+[seed,drift],()=>{for(const m of [r.chronological,r.mixed]){const p=r.future.map(v=>sigmoid(m.coefficients[0]+m.coefficients[1]*v.x+m.coefficients[2]*v.z));assert.deepEqual(m.future,metrics(r.future.map(v=>v.y),p));}});
}
for(const seed of [20261128,42,123])for(const shift of [0,1,2])for(const mechanism of ['mcar','mar'])for(const indicator of [false,true]){
 const o={seed,shift,mechanism,indicator},r=missingAudit(o),a=missingData({...o,shift:0});
 check('imputation provenance and same test '+[seed,shift,mechanism,indicator],()=>{assert.deepEqual(r.train,a.train);assert.equal(new Set([...r.train,...r.test].map(v=>v.id)).size,1000);assert.equal(r.trainOnly.mean,observedMean(r.train));assert.equal(r.pooled.mean,observedMean([...r.train,...r.test]));assert.equal(r.pooled.mean,observedMean([...r.train,...r.test].map(v=>({...v,y:1-v.y}))));for(const m of [r.trainOnly,r.pooled]){const f=v=>[1,v.x??m.mean,v.z,...(indicator?[+(v.x===null)]:[])],w=fit(r.train.map(f),r.train.map(v=>v.y));assert.deepEqual(m.coefficients,w);assert.deepEqual(m.test,metrics(r.test.map(v=>v.y),m.p));assert.ok(m.p.every(p=>Number.isFinite(p)&&p>=0&&p<=1));}});
}
check('no missingness makes predictions equal',()=>{const r=missingAudit({rate:0});assert.deepEqual(r.trainOnly.p,r.pooled.p)});
check('train-only mean invariant to test shift',()=>assert.equal(missingAudit({shift:0}).trainOnly.mean,missingAudit({shift:2}).trainOnly.mean));
console.log(count+' checks passed');
