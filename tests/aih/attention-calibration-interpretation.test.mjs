import assert from 'node:assert/strict';
import {attentionTrace} from '../../portal/aih/src/pmx-bridges.mjs';
import {attentionRowSteps} from '../../portal/aih/src/pmx-bridges-ui.mjs';
import {calibrationRows} from '../../portal/aih/src/calibration.mjs';
import {calibrationDecisions} from '../../portal/aih/src/calibration-workshop.mjs';
import {metrics,sigmoid} from '../../portal/aih/src/model.mjs';
import {importanceMechanism,importanceExperiment} from '../../portal/aih/src/importance.mjs';
import {conditionalSignal} from '../../portal/aih/src/importance-ui.mjs';
let count=0;const ck=(b,msg)=>{assert.ok(b,msg);count++},near=(a,b)=>Math.abs(a-b)<1e-10;
let cases=0;
for(const queryIndex of [0,1,2,3])for(const causal of [true,false])for(const queryGain of [0,1,3])for(const keyMix of [-1,0,1])for(const valueGain of [0,1,2])for(const positionScale of [0,1,2])for(const temperature of [.25,1,3]){
 const o={queryIndex,causal,queryGain,keyMix,valueGain,positionScale,temperature},r=attentionTrace(o),row=attentionRowSteps(r);cases++;
 ck(row.denominator>=1&&row.denominator<=4,'stable exponent sum');ck(near(row.terms.reduce((s,v)=>s+v.weight,0),1),'normalization');
 for(const v of row.terms){ck(near(v.weight,v.exp/row.denominator),'softmax');ck(v.masked===(causal&&v.j>queryIndex),'mask');if(v.masked)ck(v.exp===0&&v.weight===0,'zero masked');for(let k=0;k<2;k++)ck(near(v.contribution[k],v.weight*v.value[k]),'signed contribution');}
 for(let k=0;k<2;k++)ck(near(row.output[k],row.terms.reduce((s,v)=>s+v.contribution[k],0)),'output sum');
 const alternate=attentionTrace({...o,valueGain:0});ck(JSON.stringify(alternate.A)===JSON.stringify(r.A)&&alternate.O[queryIndex][0]===0,'value-only manipulation');
}
const attention=count;
let calCases=0;
for(const seed of [20261128,42,123])for(const n of [200,600,2000])for(const shift of [-1,0,1])for(const selected of [false,true])for(const scale of [.5,1,2,3]){
 const opts={seed,n,shift,selected,scale},rows=calibrationRows(opts),ref=calibrationRows({...opts,scale:1});
 for(const threshold of [0,.1,.2,.3,.5,.7,.8,.9,1]){const d=calibrationDecisions(rows,ref,threshold);calCases++;
 ck(Object.values(d.counts).reduce((s,v)=>s+v,0)===rows.length,'exhaustive transitions');
 for(const [sample,result] of [[ref,d.original],[rows,d.transformed]]){const m=metrics(sample.map(v=>v.y),sample.map(v=>v.p),threshold);ck(['tp','tn','fp','fn'].every(k=>m[k]===result[k]),'confusion');}
 ck(d.transformed.tp+d.transformed.fp-d.original.tp-d.original.fp===d.counts.toPositive-d.counts.toNegative,'net transitions');
 if(threshold===.5||scale===1)ck(d.counts.toPositive+d.counts.toNegative===0,'invariant classifications');
 }
}
assert.throws(()=>calibrationDecisions([{id:1,y:0,p:.1}],[{id:2,y:0,p:.1}],.5));count++;
assert.throws(()=>calibrationDecisions([{id:1,y:0,p:.1}],[{id:1,y:1,p:.1}],.5));count++;
const calibration=count-attention;
let impCases=0;
for(const rho of [0,.5,.95,1]){const fit=importanceExperiment({rho,seed:42});for(const feature of [0,1,2])for(const row of importanceMechanism(fit.w,fit.background,rho,feature)){
 const s=conditionalSignal(feature,rho,row.x);impCases++;
 const integrate=d=>{if(d.sd===0)return sigmoid(-.5+2*d.mean);let a=0,b=0;for(let i=0;i<320;i++){const z=-8+(i+.5)*.05,w=Math.exp(-z*z/2);a+=w*sigmoid(-.5+2*(d.mean+d.sd*z));b+=w;}return a/b;};
 ck(near(integrate(s.observed),row.observed),'conditioning oracle');ck(near(integrate(s.intervened),row.causal),'intervention oracle');
 ck([s.observed,s.intervened].every(d=>d.mean-d.sd>=-4&&d.mean+d.sd<=4),'display domain');
 if(feature===1&&rho===1)ck(s.observed.sd===0&&s.observed.mean===row.x&&s.intervened.sd===1,'perfect proxy');
}}
console.log(JSON.stringify({attentionCases:cases,attention,calCases,calibration,impCases,interpretation:count-attention-calibration,total:count}));
