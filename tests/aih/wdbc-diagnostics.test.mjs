import assert from 'node:assert/strict';
import {wdbcEDA,wdbcExplain,wdbcErrorBins,wdbcReproductionScript,wdbcPreview,wdbcSplit,wdbcFinal,WDBC_FAMILIES} from '../../portal/aih/src/wdbc-engine.mjs';
let n=0;const ck=v=>{assert.ok(v);n++};
const train=wdbcSplit().train;
for(const feature of [0,1,2]){
 const d=wdbcEDA(train,feature);
 ck(d.hist.reduce((s,b)=>s+b.benign+b.malignant,0)===341);
 ck(d.hist.reduce((s,b)=>s+b.malignant,0)===train.filter(r=>r.y===1).length);
 ck(d.groups.every(g=>g.q1<=g.median&&g.median<=g.q3&&g.sd>0));
 ck(Math.abs(d.correlation)<=1+1e-12);
}
for(const family of WDBC_FAMILIES){
 const m=wdbcPreview().models.find(v=>v.family===family),r=wdbcExplain(m,train[0]);
 if(m.tree){ck(r.n>=12);ck(r.p===(r.positive+1)/(r.n+2));}else{ck(Math.abs(r.intercept+r.terms.reduce((s,t)=>s+t.contribution,0)-r.score)<1e-12);ck(Math.abs(r.p-1/(1+Math.exp(-r.score)))<1e-12);}
 for(const threshold of [.1,.3,.5,.7]){
 const f=wdbcFinal(family,threshold),b=wdbcErrorBins(f.y,f.p,threshold);
 for(const key of ['tp','tn','fp','fn'])ck(b.reduce((s,v)=>s+v[key],0)===f.m[key]);
 const output=[];new Function('console',wdbcReproductionScript(family,threshold))({log:s=>output.push(JSON.parse(s))});
 ck(JSON.stringify(output[0].coefficients)===JSON.stringify(f.w));ck(JSON.stringify(output[0].tree)===JSON.stringify(f.tree));ck(JSON.stringify(output[0].metrics)===JSON.stringify(f.m));ck(JSON.stringify(output[0].baseline)===JSON.stringify(f.ref));
 }
}
console.log(n+' EDA, explanation, error and reproduction checks passed');

import {wdbcThresholdTradeoff} from '../../portal/aih/src/wdbc-engine.mjs';
import {wdbcPreview as thresholdPreview} from '../../portal/aih/src/wdbc-engine.mjs';
import assertThreshold from 'node:assert/strict';
{
 const p=thresholdPreview(),y=p.validation.map(r=>r.y);
 for(const model of p.models){
 const rows=wdbcThresholdTradeoff(y,model.validationPredictions);
 for(const r of rows){
 assertThreshold.equal(r.tp+r.tn+r.fp+r.fn,113);
 assertThreshold.equal(r.tp+r.fn,y.filter(Boolean).length);
 assertThreshold.equal(r.missCost5,r.fp+5*r.fn);
 assertThreshold.equal(r.equalCost,r.fp+r.fn);
 }
 for(let i=1;i<rows.length;i++){assertThreshold.ok(rows[i].fn>=rows[i-1].fn);assertThreshold.ok(rows[i].fp<=rows[i-1].fp);}
 }
 assertThreshold.deepEqual(wdbcThresholdTradeoff([0,1],[.3,.3])[1],{threshold:.3,tp:1,tn:0,fp:1,fn:0,sensitivity:1,specificity:0,equalCost:1,missCost5:1});
 assertThreshold.throws(()=>wdbcThresholdTradeoff([1],[NaN]),RangeError);
 console.log('Validation threshold trade-off checks passed');
}
