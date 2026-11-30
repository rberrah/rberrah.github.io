import assert from 'node:assert/strict';
import {calibrationRows,calibrationFit,calibrationBootstrap,calibrationAudit,calQuantile} from '../../portal/aih/src/calibration.mjs';
import {logit,sigmoid} from '../../portal/aih/src/model.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
check('quantile interpolation',()=>assert.equal(calQuantile([4,1,2,3],.25),1.75));
check('one class',()=>assert.equal(calibrationFit([{p:.2,y:0}]).status,'one-class'));
check('constant',()=>assert.equal(calibrationFit([{p:.2,y:0},{p:.2,y:1}]).status,'constant'));
check('separation',()=>assert.equal(calibrationFit([{p:.2,y:0},{p:.8,y:1}]).status,'separation'));
check('quasi separation',()=>assert.equal(calibrationFit([{p:.2,y:0},{p:.2,y:1},{p:.8,y:1}]).status,'separation'));
check('one class bootstrap',()=>{let b=calibrationBootstrap([{p:.2,y:0}],{reps:20});assert.equal(b.auc,null);assert.equal(b.validAuc,0);assert.deepEqual(b.brier,[.2**2,.2**2])});
check('analytic calibration fixture',()=>{const rows=[.2,.5,.8].flatMap(p=>Array.from({length:10},(_,i)=>({p,y:+(i<10*p)})));let f=calibrationFit(rows);assert.ok(Math.abs(f.offset)<1e-8&&Math.abs(f.intercept)<1e-8&&Math.abs(f.slope-1)<1e-8)});
for(const seed of [20261128,42,123])for(const n of [200,600,2000])for(const shift of [-1,0,1]){
 const o={seed,n,shift,reps:40},a=calibrationAudit(o),b=calibrationAudit({...o,scale:2});
 check('monotonic scale '+[seed,n,shift],()=>{assert.equal(a.summary.auc,b.summary.auc);assert.deepEqual(a.intervals.auc,b.intervals.auc);assert.equal(a.fit.status,'ok');assert.equal(b.fit.status,'ok');assert.ok(Math.abs(a.fit.slope/2-b.fit.slope)<1e-7);assert.ok(Math.abs(a.fit.intercept-b.fit.intercept)<1e-7)});
 check('score equations '+[seed,n,shift],()=>{const r=calibrationRows(o),f=a.fit;assert.ok(Math.abs(r.reduce((s,v)=>s+sigmoid(logit(v.p)+f.offset)-v.y,0))<1e-6);assert.ok(Math.abs(r.reduce((s,v)=>s+sigmoid(f.intercept+f.slope*logit(v.p))-v.y,0))<1e-6)});
}
check('reproducible bootstrap',()=>assert.deepEqual(calibrationAudit({reps:40}),calibrationAudit({reps:40})));
check('invalid scale',()=>assert.throws(()=>calibrationRows({scale:0})));
console.log(count+' checks passed');
