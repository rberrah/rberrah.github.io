import assert from 'node:assert/strict';
import {colliderExample,mediatorExample} from '../../portal/aih/src/causal-paths.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} != ${b}`);
for(const strength of [0,.5,1])for(const effect of [-.08,0,.08])for(const selected of [0,1])check('collider '+[strength,effect,selected],()=>{const r=colliderExample({strength,effect,selected});near(r.truth,effect);assert.ok(r.selectedMass>0&&r.selectedMass<1);assert.ok(r.arms.every(a=>a.risk>=0&&a.risk<=1&&a.severity>=0&&a.severity<=1));if(!strength)near(r.selectedContrast,effect);const other=colliderExample({strength,effect,selected:1-selected});near(r.selectedMass+other.selectedMass,1);for(let a=0;a<2;a++)near(r.arms[a].mass*r.arms[a].risk+other.arms[a].mass*other.arms[a].risk,.5*(.35+effect*a));});
check('collider analytic selected',()=>{const r=colliderExample();near(r.arms[0].severity,5/6);near(r.arms[1].severity,9/14);near(r.selectedContrast,-2/21)});
for(const strength of [0,.5,1])for(const direct of [-.08,0,.08])for(const mediatorEffect of [0,.2,.4])check('mediator '+[strength,direct,mediatorEffect],()=>{const r=mediatorExample({strength,direct,mediatorEffect});near(r.total,direct+r.indirect);r.controlled.forEach(v=>near(v,direct));assert.ok(r.natural.every(v=>v>=0&&v<=1));if(!strength||!mediatorEffect)near(r.total,direct)});
check('opposite total/direct',()=>{const r=mediatorExample();near(r.total,.16);near(r.direct,-.08);near(r.indirect,.24)});
check('invalid inputs',()=>{assert.throws(()=>colliderExample({strength:2}));assert.throws(()=>mediatorExample({direct:1}));});
console.log(count+' checks passed');
