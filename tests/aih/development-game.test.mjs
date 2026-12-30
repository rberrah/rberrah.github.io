import assert from 'node:assert/strict';
import {developmentCohort,developmentFit,developmentPreview,developmentFinal,DEVELOPMENT_MODELS,subgroupSensitivity} from '../../portal/aih/src/development-game.mjs';
let n=0;function check(name,fn){fn();n++;console.log('PASS '+name)}
for(const rate of [0,.3,.6]){
 check('disjoint '+rate,()=>{const parts=['train','validation','test'].map(k=>developmentCohort(k,rate));assert.deepEqual(parts.map(a=>a.length),[1200,600,600]);assert.equal(new Set(parts.flat().map(r=>r.id)).size,2400);assert.deepEqual(developmentCohort('train',rate),parts[0]);});
 const preview=developmentPreview(rate);
 check('preview hides test '+rate,()=>{assert.equal(preview.train.n,1200);assert.equal(preview.validation.n,600);assert.ok(!('test' in preview));assert.equal(preview.candidates.length,5);assert.ok(preview.candidates.find(m=>m.family==='leak').validation.auc>preview.candidates.find(m=>m.family==='mean').validation.auc);});
 for(const family of DEVELOPMENT_MODELS)check('locked model '+rate+'/'+family,()=>{const r=developmentFinal({rate,family,threshold:.3}),train=[...developmentCohort('train',rate),...developmentCohort('validation',rate)],m=developmentFit(train,family),test=developmentCohort('test',rate);assert.equal(r.n,600);assert.equal(new Set([...r.developmentIds,...r.testIds]).size,2400);assert.deepEqual(r.p,test.map(m.predict));assert.deepEqual(r.coefficients,m.coefficients);assert.equal(r.impute,m.impute);assert.ok(Math.abs(r.ci.delta-(r.m.brier-r.baseline.brier))<1e-12);assert.equal(r.bins.reduce((s,b)=>s+b.n,0),600);assert.equal(r.groups.reduce((s,g)=>s+g.n,0),600);const sens=subgroupSensitivity(r.groups);for(const [i,g] of r.groups.entries()){assert.equal(sens[i].events,g.tp+g.fn);assert.equal(sens[i].sensitivity,g.sensitivity);assert.ok(sens[i].ci[0]<=sens[i].sensitivity&&sens[i].ci[1]>=sens[i].sensitivity);}assert.ok(r.p.every(p=>Number.isFinite(p)&&p>=0&&p<=1));});
}
check('forbidden final leakage',()=>assert.throws(()=>developmentFinal({family:'leak'}),RangeError));
check('same patients different missingness',()=>{const a=developmentCohort('test',0),b=developmentCohort('test',.6);assert.deepEqual(a.map(r=>r.y),b.map(r=>r.y));assert.equal(a.filter(r=>r.marker===null).length,0);assert.ok(b.some(r=>r.marker===null));});
check('threshold changes decisions not probabilities',()=>{const a=developmentFinal({threshold:.1}),b=developmentFinal({threshold:.7});assert.deepEqual(a.p,b.p);assert.equal(a.m.brier,b.m.brier);assert.ok(a.m.tp>b.m.tp);});
check('training imputation only',()=>{const rows=developmentCohort('train',.3),m=developmentFit(rows,'mean'),v=rows.filter(r=>r.marker!==null).map(r=>r.marker);assert.equal(m.impute,v.reduce((s,x)=>s+x,0)/v.length);});
check('alternative choice changes outputs',()=>{const a=developmentFinal({family:'basic'}),b=developmentFinal({family:'mean'});assert.deepEqual(a.y,b.y);assert.ok(a.m.brier!==b.m.brier);});
check('subgroup sensitivity uses events and handles empty denominators',()=>{
 const result=subgroupSensitivity([{group:0,tp:5,fn:5,events:10},{group:1,tp:0,fn:0,events:0}]);
 assert.equal(result[0].sensitivity,.5);assert.ok(Math.abs(result[0].ci[0]-.2365930905)<1e-9);assert.ok(Math.abs(result[0].ci[1]-.7634069095)<1e-9);
 assert.deepEqual(result[1],{group:1,tp:0,events:0,sensitivity:null,ci:null});
 assert.throws(()=>subgroupSensitivity([{group:0,tp:3,fn:1,events:3}]),RangeError);
});
check('zero and perfect sensitivity still have uncertainty',()=>{
 const [zero,perfect]=subgroupSensitivity([{group:0,tp:0,fn:10,events:10},{group:1,tp:10,fn:0,events:10}]);
 assert.equal(zero.sensitivity,0);assert.equal(zero.ci[0],0);assert.ok(zero.ci[1]>0);assert.equal(perfect.sensitivity,1);assert.equal(perfect.ci[1],1);assert.ok(perfect.ci[0]<1);
});
console.log(n+' development checks passed');
