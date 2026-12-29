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

import {auditInterpretation,makeAuditReport} from '../../portal/aih/src/prediction-audit.mjs';
const a0=evaluatePredictions(parsePredictions('y,p\n0,.1\n0,.2'),.5);
assert.equal(a0.roc.length,0);
for(const lang of ['fr','en']){
 const text=auditInterpretation(a0,lang).join(' ');
 assert.match(text,lang==='fr'?/ROC et AUROC indéfinies/:/ROC and AUROC undefined/);
 assert.match(text,lang==='fr'?/aucun événement observé/:/no observed events/);
 assert.match(text,lang==='fr'?/aucun résultat prédit positif/:/no predicted positives/);
 const under=auditInterpretation(evaluatePredictions({y:[0,1],p:[.1,.2],ref:null}),lang).join(' ');
 assert.match(under,lang==='fr'?/sous-estimation/:/underestimation/);
 const equal=auditInterpretation(evaluatePredictions({y:[0,1],p:[.5,.5],ref:[.5,.5]}),lang).join(' ');
 assert.match(equal,lang==='fr'?/pas une preuve d’équivalence/:/not evidence of equivalence/);
 const better=auditInterpretation(evaluatePredictions({y:[0,1,0,1],p:[.1,.9,.1,.9],ref:[.5,.5,.5,.5]}),lang).join(' ');
 assert.match(better,lang==='fr'?/en faveur du modèle/:/favor the model/);
 const worse=auditInterpretation(evaluatePredictions({y:[0,1,0,1],p:[.9,.1,.9,.1],ref:[.5,.5,.5,.5]}),lang).join(' ');
 assert.match(worse,lang==='fr'?/en faveur du comparateur/:/favor the comparator/);
}
console.log('Prediction audit: original numeric/edge fixtures plus 12 bilingual interpretation assertions passed');

// Export contracts: original aggregate values, assumptions and conditional inference.
for(const lang of ['fr','en'])for(const result of [r,a0]){
 const report=makeAuditReport(result,.3,lang);
 const {schema,metadata,...aggregate}=report;
 const {roc,...oldAggregate}=result;
 assert.deepEqual(aggregate,{threshold:.3,...oldAggregate});
 assert.equal(schema,'aih-prediction-audit.v1');
 assert.equal(metadata.language,lang);
 assert.equal(metadata.clinicalUse,false);assert.equal(metadata.rawRowsIncluded,false);
 assert.equal(metadata.inputProvenance,'not_verified');
 assert.equal(metadata.classificationRule,'p >= threshold');
 assert.equal(metadata.calibrationBins,10);
 assert.deepEqual(metadata.interpretation,auditInterpretation(result,lang));
 assert.deepEqual(metadata.pairedBootstrap,result.delta?{draws:500,seed:721,interval:'conditional percentile 95%',contrast:'Brier(model) - Brier(reference)',unit:'independent row'}:null);
 assert.equal(Object.hasOwn(report,'roc'),false);
 for(const field of ['y','p','raw','ref'])assert.equal(Object.hasOwn(report,field),false);
 assert.deepEqual(JSON.parse(JSON.stringify(report)),report);
}
console.log('Aggregate audit export contract passed in both languages and paired/unpaired cases');

import {decisionCurve,decisionCurveWindow,auditDecisionCurvePlot} from '../../portal/aih/src/prediction-audit.mjs';
const curve=decisionCurve(d);
assert.equal(curve.length,19);
assert.equal(curve[0].threshold,.05);assert.equal(curve.at(-1).threshold,.95);
for(const point of curve){
 const selected=evaluatePredictions(d,point.threshold);
 for(const key of ['model','all','none','reference'])assert.ok(Math.abs(point[key]-selected.net[key])<1e-12);
}
assert.ok(Math.abs(curve.find(x=>x.threshold===.3).model-11/28)<1e-12);
assert.ok(curve.some(x=>x.model<0));
const wrong=decisionCurve({y:[0,0],p:[1,1]});assert.ok(wrong.every(x=>x.model<0&&x.reference===null));
assert.ok(decisionCurve({y:[1,1],p:[1,1]}).every(x=>x.model===1&&x.all===1));
assert.throws(()=>decisionCurve({y:[0,1],p:[0,1],ref:[.5]}));
assert.throws(()=>decisionCurve({y:[0,2],p:[0,1]}));
assert.throws(()=>decisionCurve({y:[0,1],p:[0,NaN]}));
assert.equal(decisionCurveWindow(curve,'lower').length,10);assert.equal(decisionCurveWindow(curve,'upper').length,10);
assert.throws(()=>decisionCurveWindow(curve,'invalid'),RangeError);
for(const lang of ['fr','en']){
 const visible=auditDecisionCurvePlot(curve,.3,lang,'lower'),outside=auditDecisionCurvePlot(curve,.3,lang,'upper');
 assert.equal((visible.match(/data-decision-series=/g)||[]).length,4);
 assert.match(visible,/data-decision-selected/);assert.doesNotMatch(outside,/data-decision-selected/);
 assert.equal((auditDecisionCurvePlot(wrong,.3,lang).match(/data-decision-series=/g)||[]).length,3);
 assert.match(outside,lang==='fr'?/hors de la fenêtre affichée/:/outside the visible window/);
 assert.doesNotMatch(visible,/NaN|Infinity/);
 const exported=makeAuditReport(evaluatePredictions(d,.3),.3,lang);
 assert.deepEqual(exported.decisionCurve,curve);assert.equal(exported.metadata.decisionCurve.selectedThresholdOptimized,false);
 assert.equal(exported.metadata.rawRowsIncluded,false);
}
console.log('Decision curve: nineteen thresholds, signed and degenerate cases, bilingual view and aggregate export passed');

import {incrementalDecisionCurve,auditIncrementalBenefitPlot} from '../../portal/aih/src/prediction-audit.mjs';
const incremental=incrementalDecisionCurve(curve);
assert.equal(incremental.length,19);
for(let i=0;i<curve.length;i++)assert.equal(incremental[i].delta,curve[i].model-curve[i].reference);
assert.ok(Math.abs(incremental.find(r=>r.threshold===.3).delta-3/28)<1e-12);
assert.deepEqual(incrementalDecisionCurve(wrong),[]);
assert.equal(auditIncrementalBenefitPlot(wrong,.3,'fr'),'');
assert.throws(()=>incrementalDecisionCurve([curve[0],wrong[0]]),RangeError);
assert.throws(()=>incrementalDecisionCurve([{threshold:.2,model:NaN,reference:0}]),RangeError);
const identical=decisionCurve({y:[0,1],p:[.4,.8],ref:[.4,.8]});
assert.ok(incrementalDecisionCurve(identical).every(r=>r.delta===0));
for(const lang of ['fr','en']){
 const lower=auditIncrementalBenefitPlot(curve,.3,lang,'lower'),upper=auditIncrementalBenefitPlot(curve,.3,lang,'upper');
 assert.equal((lower.match(/data-incremental-point/g)||[]).length,10);
 assert.equal((upper.match(/data-incremental-point/g)||[]).length,10);
 assert.equal((lower.match(/data-incremental-selected/g)||[]).length,1);
 assert.equal((lower.match(/data-incremental-track/g)||[]).length,10);
 assert.equal((lower.match(/data-incremental-value/g)||[]).length,11);
 assert.ok(lower.includes('data-incremental-axis'));
 assert.equal((upper.match(/data-incremental-selected/g)||[]).length,0);
 assert.ok(lower.includes(lang==='fr'?'aucun seuil n’est optimisé':'no threshold is optimized'));
 assert.ok(upper.includes(lang==='fr'?'pas dans cette fenêtre':'outside'));
 assert.ok(auditIncrementalBenefitPlot(identical,.3,lang).includes('data-delta="0"'));
}
console.log('Incremental net benefit: exact paired contrasts, zero/missing comparator, range and bilingual decisions passed');

import {pairedDecisionChanges,auditPairedDecisionPanel} from '../../portal/aih/src/prediction-audit.mjs';
for(const point of curve){
 const selected=evaluatePredictions(d,point.threshold),c=selected.pairedDecisions;
 assert.equal(c.deltaTP,selected.m.tp-selected.reference.tp);assert.equal(c.deltaFP,selected.m.fp-selected.reference.fp);
 assert.ok(Math.abs(c.deltaNet-(selected.net.model-selected.net.reference))<1e-12);
 assert.ok(Math.abs(c.tpContribution+c.fpContribution-c.deltaNet)<1e-12);
 assert.equal(Object.values(c.events).reduce((a,b)=>a+b,0),2);
 assert.equal(Object.values(c.nonevents).reduce((a,b)=>a+b,0),2);
}
const cancel=evaluatePredictions(d,.5).pairedDecisions;
assert.equal(cancel.changed,2);assert.equal(cancel.deltaTP,-1);assert.equal(cancel.deltaFP,-1);assert.equal(cancel.deltaNet,0);
assert.deepEqual(cancel.events,{added:0,removed:1,unchangedPositive:1,unchangedNegative:0});
assert.deepEqual(cancel.nonevents,cancel.events);
const swaps=pairedDecisionChanges({y:[1,1,0,0],p:[.8,.2,.9,.1],ref:[.2,.8,.1,.9]},.5);
assert.equal(swaps.changed,4);assert.equal(swaps.deltaNet,0);assert.equal(swaps.events.added,1);assert.equal(swaps.nonevents.removed,1);
assert.equal(pairedDecisionChanges({y:[0,1],p:[.1,.9]},.5),null);assert.equal(auditPairedDecisionPanel(null,'fr'),'');
assert.throws(()=>pairedDecisionChanges({y:[0,1],p:[.1,.9],ref:[.1]},.5));assert.throws(()=>pairedDecisionChanges(d,1));
for(const lang of ['fr','en']){
 const panel=auditPairedDecisionPanel(cancel,lang);
 assert.match(panel,/data-paired-changed="2"/);
 assert.match(panel,lang==='fr'?/les contributions s’annulent/:/contributions cancel/);
 assert.doesNotMatch(panel,/NaN|Infinity/);
 assert.deepEqual(makeAuditReport(evaluatePredictions(d,.5),.5,lang).pairedDecisions,cancel);
}
console.log('Paired decision changes: all 19 thresholds, cancellation, swaps, missing comparator, bilingual panel and aggregate export passed');
