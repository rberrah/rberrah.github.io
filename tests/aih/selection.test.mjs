import assert from 'node:assert/strict';
import {selectionData,selectionTable,evaluateLocked,CANDIDATES} from '../../portal/aih/src/selection.mjs';
import {ridgeFit,regPredict,regRMSE} from '../../portal/aih/src/regression.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
check('candidate grid',()=>assert.equal(new Set(CANDIDATES.map(x=>x.id)).size,12));
check('unknown candidate rejected',()=>assert.throws(()=>evaluateLocked(42,'invalid'),RangeError));
for(const seed of [20261128,42,123]){
 const {train,validation,test}=selectionData(seed),s=selectionTable(seed);
 check('disjoint fixed split '+seed,()=>{assert.deepEqual([train.length,validation.length,test.length],[32,48,500]);assert.equal(new Set([...train,...validation,...test].map(r=>r.id)).size,580);});
 check('reproducible table '+seed,()=>assert.deepEqual(s,selectionTable(seed)));
 check('no test metrics in candidate table '+seed,()=>assert.ok(s.rows.every(r=>!('testRMSE' in r)&&Number.isFinite(r.trainRMSE)&&Number.isFinite(r.validationRMSE))));
 check('validation minimum '+seed,()=>assert.equal(s.best.validationRMSE,Math.min(...s.rows.map(r=>r.validationRMSE))));
 for(const row of s.rows)check('independent fit and refit '+seed+'/'+row.id,()=>{
  const w=ridgeFit(train,row.degree,row.lambda),p=x=>regPredict(w,x);assert.equal(row.validationRMSE,regRMSE(validation,p));assert.equal(row.trainRMSE,regRMSE(train,p));
  const r=evaluateLocked(seed,row.id),w2=ridgeFit([...train,...validation],row.degree,row.lambda);assert.equal(r.testRMSE,regRMSE(test,x=>regPredict(w2,x)));assert.equal(r.nFit,80);assert.equal(r.nTest,500);assert.ok(Number.isFinite(r.baselineRMSE));
 });
 console.log('seed',seed,'best',s.best,'test',evaluateLocked(seed,s.best.id));
}
console.log(count+' checks passed');
