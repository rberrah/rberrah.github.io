import assert from 'node:assert/strict';
import {ensembleData,ensembleBoostFit,ensembleBoostPath,ensembleBoostHistory,ensembleFit,ensembleTreePredict} from '../../portal/aih/src/ensemble.mjs';
let n=0;const ck=v=>{assert.ok(v);n++};
for(const scenario of ['linear','interaction'])for(const depth of [1,3]){
 const {train,validation}=ensembleData(20261128,scenario),model=ensembleBoostFit(train,depth),f=ensembleFit(train,'boosting',depth);
 const history=ensembleBoostHistory(model,train),v=ensembleBoostHistory(model,validation);
 ck(history.length===49&&v.length===49);ck(history.every((a,i)=>!i||a.logloss<=history[i-1].logloss+1e-12));ck(v.every(a=>a.brier>=0&&a.brier<=1));
 for(const row of validation.slice(0,10)){const path=ensembleBoostPath(model,row.x,row.y);ck(Math.abs(path.at(-1).p-f(row.x))<1e-14);ck(path.every((p,i)=>!i||Math.abs(p.score-path[i-1].score-p.increment)<1e-12));ck(path.every(p=>Math.abs(p.residual-(row.y-p.p))<1e-12));}
 const short=ensembleBoostFit(train,depth,20261128,12,.4);
 ck(JSON.stringify(short.trees)===JSON.stringify(model.trees.slice(0,12)));
}
console.log(n+' boosting trace assertions passed');
