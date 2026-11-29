import assert from 'node:assert/strict';
import {ensembleData,ensembleCompare,ensembleTest} from '../../portal/aih/src/ensemble.mjs';
import {auditPreview,auditFinal} from '../../portal/aih/src/journeys.mjs';
import {DEVELOPMENT_MODELS,developmentFinal} from '../../portal/aih/src/development-game.mjs';

// Exercise all public generator seeds and all exposed missingness levels.
// Checks are conditional on the deterministic teaching scenarios, not clinical validation.
let count=0;
function ck(v,msg){assert.ok(v,msg);count++;}
for(const scenario of ['linear','interaction'])for(const seed of [20261128,42,123]){
 const data=ensembleData(seed,scenario),models=ensembleCompare(seed,scenario),tested=ensembleTest(seed,scenario,models);
 const best=models.reduce((a,b)=>a.validation.brier<=b.validation.brier?a:b),result=tested.find(x=>x.family===best.family);
 ck(new Set([...data.train,...data.validation,...data.test].map(r=>r.id)).size===1500,'ensemble disjoint');
 ck(tested.length===7&&tested.every(m=>m.p.length===600&&m.p.every(p=>Number.isFinite(p)&&p>=0&&p<=1)),'ensemble probabilities');
 ck(tested.every(m=>m.y.every((y,i)=>y===data.test[i].y)),'ensemble common test');
 ck(result.depth===best.depth,'frozen depth');
 ck(result.test.brier>=0&&result.test.brier<=1,'Brier range');
 console.log('ENSEMBLE_SCENARIO '+JSON.stringify({scenario,seed,selected:best.family,validationBrier:best.validation.brier,testBrier:result.test.brier}));
}
for(const scale of [1,2,3])for(const shift of [-1,0,1]){
 const p=auditPreview({scale,shift,method:'full',threshold:.3});
 const x=auditFinal({scale,shift,method:'full',threshold:.3}),y=auditFinal({scale,shift,method:'full',threshold:.7});
 ck(JSON.stringify(x.coef)===JSON.stringify(p.coef),'audit frozen coefficients');
 ck(JSON.stringify(x.updated.p)===JSON.stringify(y.updated.p),'audit threshold invariance');
 ck(x.updated.m.auc===y.updated.m.auc&&x.updated.m.brier===y.updated.m.brier,'audit metric invariance');
 ck(Number.isFinite(x.updated.m.calIntercept)&&Number.isFinite(x.updated.m.calSlope),'audit calibration finite');
 ck(x.ci.lo<=x.ci.hi,'audit interval');
}
for(const rate of [0,.3,.6])for(const family of DEVELOPMENT_MODELS){
 const x=developmentFinal({rate,family,threshold:.1}),y=developmentFinal({rate,family,threshold:.7});
 ck(JSON.stringify(x.p)===JSON.stringify(y.p),'development threshold invariance');
 ck(x.m.auc===y.m.auc&&x.m.brier===y.m.brier,'development metric invariance');
 ck(x.m.tp>=y.m.tp&&x.m.fp>=y.m.fp,'development threshold ordering');
 ck(x.groups.reduce((s,g)=>s+g.n,0)===600,'development group count');
 ck(x.ci.lo<=x.ci.hi,'development interval');
}
assert.equal(count,135);
console.log(count+' alternate scenario checks passed');
