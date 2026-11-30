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
 ck(Math.abs(r.intercept+r.terms.reduce((s,t)=>s+t.contribution,0)-r.score)<1e-12);
 ck(Math.abs(r.p-1/(1+Math.exp(-r.score)))<1e-12);
 for(const threshold of [.1,.3,.5,.7]){
 const f=wdbcFinal(family,threshold),b=wdbcErrorBins(f.y,f.p,threshold);
 for(const key of ['tp','tn','fp','fn'])ck(b.reduce((s,v)=>s+v[key],0)===f.m[key]);
 const output=[];new Function('console',wdbcReproductionScript(family,threshold))({log:s=>output.push(JSON.parse(s))});
 ck(JSON.stringify(output[0].coefficients)===JSON.stringify(f.w));ck(JSON.stringify(output[0].metrics)===JSON.stringify(f.m));ck(JSON.stringify(output[0].baseline)===JSON.stringify(f.ref));
 }
}
console.log(n+' EDA, explanation, error and reproduction checks passed');
