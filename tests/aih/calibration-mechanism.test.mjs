import assert from 'node:assert/strict';
import {calibrationOracle,calibrationReliability,calibrationPairedScale,calibrationRepeated,calibrationWorkshop,calibrationRows} from '../../portal/aih/src/calibration.mjs';
import {sigmoid,logit} from '../../portal/aih/src/model.mjs';
let n=0;const ck=v=>{assert.ok(v);n++};
for(const scale of [.5,1,2,3])for(const shift of [-1,0,1])for(const selected of [false,true]){
 const o={scale,shift,selected,n:200,reps:40},r=calibrationWorkshop(o);
 ck(r.summary.auc===r.reference.auc);
 ck(r.reliability.reduce((s,v)=>s+v.n,0)===r.rows.length);
 ck(r.reliability.reduce((s,v)=>s+v.k,0)===r.rows.reduce((s,v)=>s+v.y,0));
 ck(r.reliability.every(v=>v.n?v.ci[0]<=v.y&&v.ci[1]>=v.y:v.ci===null&&v.p===null));
 ck(Math.abs(r.paired.delta-(r.summary.brier-r.reference.brier))<1e-12);
 ck(r.paired.ci[0]<=r.paired.ci[1]);
 ck(r.rows.every(v=>Math.abs(calibrationOracle(v.p,o)-sigmoid(-2+2*v.x+.7*v.g+shift+(selected?Math.log(4):0)))<1e-12));
 if(scale===1)ck(r.paired.values.every(v=>v===0));
}
const a=calibrationRepeated({n:200},20),b=calibrationRepeated({n:200},20);ck(JSON.stringify(a)===JSON.stringify(b));ck(a.valid===20);ck(a.values.every(v=>v.n===200&&v.brier>=0&&v.brier<=1));
const rows=calibrationRows({n:200});assert.throws(()=>calibrationPairedScale(rows,rows.slice(1)));
console.log(n+' calibration mechanism assertions passed');
