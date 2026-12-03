import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {guidedComparison,sameTrialSnapshot} from '../../portal/aih/src/edition.mjs';
import {regData,ridgeGradientTrace} from '../../portal/aih/src/regression.mjs';
import {neuralInit,neuralBackpropProbe} from '../../portal/aih/src/neural.mjs';
import {attentionTrace} from '../../portal/aih/src/pmx-bridges.mjs';
import {calibrationWorkshop} from '../../portal/aih/src/calibration.mjs';
import {symbolicSearch,symbolicSelect,grayboxExperiment,grayboxPredict,grayboxTruth} from '../../portal/aih/src/symbolic.mjs';
import {validationExperiment} from '../../portal/aih/src/validation.mjs';
import {missingAudit} from '../../portal/aih/src/split-audit.mjs';
import {wdbcSplit,wdbcPreview,wdbcFinal,wdbcThresholdTradeoff,wdbcReproductionScript,WDBC_FAMILIES} from '../../portal/aih/src/wdbc-engine.mjs';
let count=0;
const check=(condition,message)=>{assert.ok(condition,message);count++};
const near=(a,b)=>Math.abs(a-b)<1e-10*Math.max(1,Math.abs(a),Math.abs(b));
const snap=(x,y,context='fixed')=>({x,y,context});
for(const mode of ['step','increase','change']){
 check(guidedComparison(snap(1,2),snap(2,1),mode).direction==='down',mode);
 check(guidedComparison(snap(1,2),snap(2,3),mode).direction==='up',mode);
 check(guidedComparison(snap(1,2),snap(2,2+1e-12),mode).direction==='same',mode);
 check(guidedComparison(snap(1,2),snap(1,3),mode).status==='unchanged',mode);
 check(guidedComparison(snap(1,2),snap(2,3,'changed'),mode).status==='context',mode);
 check(guidedComparison(snap(1,2),snap(2,NaN),mode).status==='undefined',mode);
}
check(guidedComparison(snap(0,1),snap(2,2),'step').status==='direction','one step');
check(guidedComparison(snap(2,1),snap(1,2),'increase').status==='direction','increasing');
const recorded={...snap(1,2),z:3};
check(sameTrialSnapshot(recorded,{...recorded}),'exact recorded snapshot');
for(const [field,value] of [['x',2],['y',3],['z',4],['context','other']])check(!sameTrialSnapshot(recorded,{...recorded,[field]:value}),'changed '+field);
check(!sameTrialSnapshot(recorded,null),'missing snapshot');
const trace=ridgeGradientTrace(regData().train,{rate:.2,steps:1});
check(trace.history[1].loss<trace.history[0].loss,'objective drops for default step');
const w=neuralInit(4),p0=neuralBackpropProbe(w,[.5,.5],0),p1=neuralBackpropProbe(w,[.5,.5],1);
check(near(p0.p,p1.p),'probe target cannot affect forward pass');check(near(p0.delta-p1.delta,1),'output error changes by one');
for(const queryIndex of [0,1,2,3]){const a=attentionTrace({queryIndex}),b=attentionTrace({queryIndex,valueGain:0});check(JSON.stringify(a.A)===JSON.stringify(b.A),'attention weights invariant');check(b.O[queryIndex][0]===0,'value output zero');}
const c1=calibrationWorkshop({scale:1}),c2=calibrationWorkshop({scale:2});check(c1.summary.auc===c2.summary.auc,'rank invariant');check(c1.summary.brier!==c2.summary.brier,'Brier not invariant');
for(const law of ['saturation','quadratic','outside']){const search=symbolicSearch({law});let prev=Infinity;for(const penalty of [0,.001,.005,.02,.1]){const selected=symbolicSelect(search,penalty);check(selected.complexity<=prev,'complexity nonincreasing');prev=selected.complexity;}}
const a=validationExperiment({threshold:.2}).sample,b=validationExperiment({threshold:.8}).sample;check(b.sensitivity<=a.sensitivity&&b.specificity>=a.specificity,'threshold monotonicity');check(a.auc===b.auc&&a.brier===b.brier,'threshold-independent scores');
const s0=missingAudit({shift:0}),s2=missingAudit({shift:2});check(s0.trainOnly.mean===s2.trainOnly.mean,'train-only mean invariant');check(s2.pooled.mean>s0.pooled.mean,'pooled mean contaminated');
const splits=wdbcSplit(),ids=Object.values(splits).flatMap(rows=>rows.map(r=>r.id));check(ids.length===569&&new Set(ids).size===569,'split disjoint');check(splits.train.length===341&&splits.validation.length===113&&splits.test.length===115,'split sizes');
const preview=wdbcPreview();check(!Object.hasOwn(preview,'test'),'preview not exposing test');
for(const family of WDBC_FAMILIES){const v=preview.models.find(m=>m.family===family);const trade=wdbcThresholdTradeoff(preview.validation.map(r=>r.y),v.validationPredictions);for(const row of trade){const report=wdbcFinal(family,row.threshold);check(report.y.length===115&&report.devIds.length===454,'test and refit sizes');check(report.devIds.every(id=>!report.testIds.includes(id)),'no test ID in development');check(row.fn+row.fp<=113,'validation counts');const replay=JSON.parse(execFileSync(process.execPath,['--input-type=module','-'],{input:wdbcReproductionScript(family,row.threshold),encoding:'utf8'}));check(replay.family===family&&replay.threshold===row.threshold&&replay.n===115,'reproduction protocol');check(Object.keys(report.m).every(k=>typeof report.m[k]!=='number'?report.m[k]===replay.metrics[k]:near(report.m[k],replay.metrics[k])),'reproduction metrics');}}
assert.throws(()=>wdbcFinal('leak',.3));count++;
console.log(`${count} native assertions passed`);
