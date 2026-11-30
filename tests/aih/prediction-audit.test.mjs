import assert from 'node:assert/strict';
import {parsePredictions,evaluatePredictions} from '../../portal/aih/src/prediction-audit.mjs';
const d=parsePredictions('y,p,p_ref\n1,.8,.5\n0,.2,.5\n1,.4,.5\n0,.6,.5');
assert.equal(evaluatePredictions(d,.5).m.auc,.75);
assert.equal(evaluatePredictions(d,.5).m.tp,1);
assert.ok(Math.abs(evaluatePredictions(d,.5).m.brier-.2)<1e-12);
assert.equal(evaluatePredictions(d,.1).m.auc,evaluatePredictions(d,.9).m.auc);
assert.equal(evaluatePredictions(d,.1).m.brier,evaluatePredictions(d,.9).m.brier);
assert.deepEqual(parsePredictions('y;p\n0;.3\n1;.8'),{y:[0,1],p:[.3,.8],ref:null});
for(const bad of ['id,y,p\n1,0,.2\n2,1,.3','y,p\n1,\n0,.2','y,p\n0,1.1\n1,.2','y,p\n2,.1\n1,.2','y,p\n0,.2','y,p\n0,NaN\n1,.2'])assert.throws(()=>parsePredictions(bad));
assert.equal(evaluatePredictions(parsePredictions('y,p\n0,.1\n0,.2')).m.auc,null);

const separated=evaluatePredictions(parsePredictions('y,p\n0,0\n0,.2\n1,.8\n1,1'));
assert.equal(separated.cal.status,'separation');assert.equal(separated.cal.slope,null);
assert.equal(separated.m.auc,1);
const constant=evaluatePredictions(parsePredictions('y,p\n0,.2\n1,.2'));
assert.equal(constant.cal.status,'constant');assert.equal(constant.cal.slope,null);
assert.equal(evaluatePredictions(parsePredictions('y,p\n0,.1\n0,.2')).cal.status,'one-class');
const r=evaluatePredictions(d);assert.equal(r.reliability.length,10);assert.equal(r.reliability.reduce((s,b)=>s+b.n,0),4);assert.ok(r.reliability.filter(b=>!b.n).every(b=>b.y===null&&b.ci===null));
