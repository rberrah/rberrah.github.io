import assert from 'node:assert/strict';
import {repeatedExperiment} from '../../portal/aih/src/repeated.mjs';
let count=0;
function check(name,fn){fn();count++;console.log('PASS '+name)}
check('reproducible',()=>assert.deepEqual(repeatedExperiment(),repeatedExperiment()));
check('different seed',()=>assert.notDeepEqual(repeatedExperiment(),repeatedExperiment({seed:42})));
check('invalid inputs',()=>{for(const overlap of [-1,101,.5,NaN])assert.throws(()=>repeatedExperiment({overlap}),RangeError);});
for(const seed of [20261127,42,123]){
 const clean=repeatedExperiment({seed}),full=repeatedExperiment({seed,overlap:100});
 check('clean constant AUC '+seed,()=>assert.equal(clean.auc,.5));
 check('full leakage perfect AUC and Brier '+seed,()=>{assert.equal(full.auc,1);assert.equal(full.brier,0)});
 for(const overlap of [0,25,50,75,100]){
  const r=repeatedExperiment({seed,overlap});
  check('controlled split '+seed+'/'+overlap,()=>{
   assert.equal(r.train.length,600);assert.equal(new Set(r.train.map(p=>p.id)).size,200);assert.equal(r.test.length,100);
   assert.deepEqual(r.test,clean.test);assert.equal(r.shared,overlap);
   const keys=new Set(r.train.map(p=>p.id+':'+p.visit));assert.equal(keys.size,600);assert.ok(r.test.every(p=>!keys.has(p.id+':'+p.visit)));
   assert.ok(r.prediction.every(p=>p>=0&&p<=1));assert.ok(r.brier>=0&&r.brier<=1);
  });
 }
}
console.log(count+' checks passed');
