import assert from 'node:assert/strict';
import {developmentCohort,developmentFit,developmentPreview,developmentFinal,DEVELOPMENT_MODELS} from '../../portal/aih/src/development-game.mjs';
let n=0;function check(name,fn){fn();n++;console.log('PASS '+name)}
for(const rate of [0,.3,.6]){
 check('disjoint '+rate,()=>{const parts=['train','validation','test'].map(k=>developmentCohort(k,rate));assert.deepEqual(parts.map(a=>a.length),[1200,600,600]);assert.equal(new Set(parts.flat().map(r=>r.id)).size,2400);assert.deepEqual(developmentCohort('train',rate),parts[0]);});
 const preview=developmentPreview(rate);
 check('preview hides test '+rate,()=>{assert.equal(preview.train.n,1200);assert.equal(preview.validation.n,600);assert.ok(!('test' in preview));assert.equal(preview.candidates.length,5);assert.ok(preview.candidates.find(m=>m.family==='leak').validation.auc>preview.candidates.find(m=>m.family==='mean').validation.auc);});
 for(const family of DEVELOPMENT_MODELS)check('locked model '+rate+'/'+family,()=>{const r=developmentFinal({rate,family,threshold:.3}),train=[...developmentCohort('train',rate),...developmentCohort('validation',rate)],m=developmentFit(train,family),test=developmentCohort('test',rate);assert.equal(r.n,600);assert.equal(new Set([...r.developmentIds,...r.testIds]).size,2400);assert.deepEqual(r.p,test.map(m.predict));assert.deepEqual(r.coefficients,m.coefficients);assert.equal(r.impute,m.impute);assert.ok(Math.abs(r.ci.delta-(r.m.brier-r.baseline.brier))<1e-12);assert.equal(r.bins.reduce((s,b)=>s+b.n,0),600);assert.equal(r.groups.reduce((s,g)=>s+g.n,0),600);assert.ok(r.p.every(p=>Number.isFinite(p)&&p>=0&&p<=1));});
}
check('forbidden final leakage',()=>assert.throws(()=>developmentFinal({family:'leak'}),RangeError));
check('same patients different missingness',()=>{const a=developmentCohort('test',0),b=developmentCohort('test',.6);assert.deepEqual(a.map(r=>r.y),b.map(r=>r.y));assert.equal(a.filter(r=>r.marker===null).length,0);assert.ok(b.some(r=>r.marker===null));});
check('threshold changes decisions not probabilities',()=>{const a=developmentFinal({threshold:.1}),b=developmentFinal({threshold:.7});assert.deepEqual(a.p,b.p);assert.equal(a.m.brier,b.m.brier);assert.ok(a.m.tp>b.m.tp);});
check('training imputation only',()=>{const rows=developmentCohort('train',.3),m=developmentFit(rows,'mean'),v=rows.filter(r=>r.marker!==null).map(r=>r.marker);assert.equal(m.impute,v.reduce((s,x)=>s+x,0)/v.length);});
check('alternative choice changes outputs',()=>{const a=developmentFinal({family:'basic'}),b=developmentFinal({family:'mean'});assert.deepEqual(a.y,b.y);assert.ok(a.m.brier!==b.m.brier);});
console.log(n+' development checks passed');
