import assert from 'node:assert/strict';
import {wilson,validationData,validationSummary,validationExperiment} from '../../portal/aih/src/validation.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
check('empty intervals',()=>assert.equal(wilson(0,0),null));
check('known Wilson interval',()=>{let [a,b]=wilson(5,10);assert.ok(Math.abs(a-.23659309)<1e-7&&Math.abs(b-.76340691)<1e-7)});
check('boundary Wilson',()=>{assert.equal(wilson(0,10)[0],0);assert.equal(wilson(10,10)[1],1)});
check('invalid inputs',()=>{assert.throws(()=>wilson(2,1));assert.throws(()=>validationData({minority:2}));});
check('empty group',()=>assert.deepEqual(validationSummary([]),{n:0}));
check('no events',()=>{const r=validationSummary([{p:.1,y:0}]);assert.equal(r.sensitivityCI,null);assert.equal(r.auc,null);assert.equal(r.ppvCI,null)});
for(const seed of [20261128,42,123])for(const n of [200,600,2000])for(const minority of [.1,.5]){
 const base={seed,n,minority},a=validationData(base),b=validationData({...base,selected:true}),c=validationData({...base,shift:1});
 check('paired scenarios '+[seed,n,minority],()=>{assert.deepEqual(a.population,b.population);assert.deepEqual(a.population.map(r=>r.p),c.population.map(r=>r.p));assert.ok(b.sample.every(r=>a.population[r.id]===r||JSON.stringify(r)===JSON.stringify(a.population[r.id])));assert.equal(b.sample.filter(r=>r.y).length,a.population.filter(r=>r.y).length);assert.ok(c.population.filter(r=>r.y).length>=a.population.filter(r=>r.y).length)});
 for(const shift of [-1,0,1])check('summary '+[seed,n,minority,shift],()=>{const r=validationExperiment({...base,shift,selected:true});assert.equal(r.groups.reduce((s,g)=>s+g.n,0),r.sample.n);assert.ok(r.sample.observed>=r.population.observed);assert.ok(r.sample.brier>=0&&r.sample.brier<=1);assert.ok(r.sample.prevalenceCI[0]<=r.sample.observed+1e-12&&r.sample.prevalenceCI[1]>=r.sample.observed-1e-12)});
}
console.log(count+' checks passed');
