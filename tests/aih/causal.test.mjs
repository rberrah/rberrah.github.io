import assert from 'node:assert/strict';
import {causalData,causalEstimate,causalExperiment} from '../../portal/aih/src/causal.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
check('analytic stratification',()=>{const rows=[{u:0,a:0,y:0},{u:0,a:0,y:0},{u:0,a:1,y:0},{u:1,a:0,y:1},{u:1,a:1,y:1},{u:1,a:1,y:1}];const r=causalEstimate(rows);near(r.naive,1/3);near(r.standardized,0);near(r.ipw,0);});
check('empty cell',()=>{const r=causalEstimate([{u:0,a:0,y:0},{u:1,a:1,y:1}]);assert.equal(r.status,'empty-cell');assert.equal(r.ipw,null)});
check('missing confounder',()=>assert.equal(causalExperiment({observed:false}).status,'unmeasured'));
check('invalid inputs',()=>{assert.throws(()=>causalData({strength:2}));assert.throws(()=>causalEstimate([]));});
for(const seed of [20261128,42,123])for(const strength of [0,.6,.96,1])for(const effect of [-.08,0,.08]){
 const r=causalExperiment({seed,strength,effect,n:1000});
 check('scenario '+[seed,strength,effect],()=>{assert.equal(r.rows.length,1000);assert.equal(r.truth,effect);assert.ok(r.rows.every(x=>x.y===(x.a?x.y1:x.y0)));assert.equal(new Set(r.rows.map(x=>x.id)).size,1000);assert.equal(r.groups.reduce((s,g)=>s+g.n,0),1000);if(strength===1){assert.equal(r.status,'structural');assert.equal(r.standardized,null);assert.equal(r.ipw,null);}else if(r.status==='ok'){near(r.standardized,r.ipw);assert.ok(r.maxWeight>=1);assert.ok(r.ess.every((v,i)=>v>0&&v<=r.groups.reduce((s,g)=>s+(i?g.n1:g.n0),0)+1e-10));}});
}
check('paired assignment under effect change',()=>assert.deepEqual(causalData({effect:-.08}).map(r=>[r.u,r.a,r.y0]),causalData({effect:.08}).map(r=>[r.u,r.a,r.y0])));
check('illustrative Simpson reversal',()=>{const r=causalExperiment();assert.ok(r.naive>0);assert.ok(r.standardized<0)});
console.log(count+' checks passed');
