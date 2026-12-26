import assert from 'node:assert/strict';
import {restoreWisconsin,serializeWisconsin,transportContrast,calibrationOddsContrast} from '../../portal/aih/src/wisconsin-ui.mjs';
import {wdbcFinal} from '../../portal/aih/src/wdbc-engine.mjs';
let n=0;const ck=v=>{assert.ok(v);n++};
const complete=(family,threshold)=>{const report=wdbcFinal(family,threshold),d=transportContrast(report.m).direction,c=calibrationOddsContrast(report.cal.slope).direction;return {family,threshold,transferFirst:d,transferForecast:d,transferPolicy:'validate',calibrationFirst:c,calibrationForecast:c};};
const valid={step:6,axis:2,viewed:true,leakSeen:true,leakActive:false,family:'three',reason:'brier',threshold:.7,conclusion:'private text',...complete('three',.7)};
const encoded=serializeWisconsin(valid),r=restoreWisconsin(encoded);
ck(!encoded.includes('private text'));ck(r.step===6);ck(r.report.family==='three');ck(r.report.threshold===.7);ck(r.conclusion==='');ck(restoreWisconsin('garbage').step===0);ck(restoreWisconsin(JSON.stringify({...valid,leakActive:true})).step===0);ck(restoreWisconsin(JSON.stringify({...valid,viewed:false})).step===0);ck(restoreWisconsin(JSON.stringify({...valid,family:'leak'})).step===0);ck(restoreWisconsin(JSON.stringify({...valid,step:2,leakActive:true})).leakActive);
console.log(n+' resume checks passed');

for(const family of ['tree-2','tree-5']){const t=restoreWisconsin(serializeWisconsin({...valid,...complete(family,.7)}));ck(t.step===6&&t.report.family===family&&t.report.tree!=null);}

for(const probe of [0,1,100,200,300,340]){const v=restoreWisconsin(serializeWisconsin({...valid,probe}));ck(v.probe===probe&&v.report.family==='three');}
ck(restoreWisconsin(JSON.stringify({...valid,probe:99999})).probe===0);ck(restoreWisconsin(JSON.stringify(valid)).probe===0);

// Older completed dossiers must return to the new mandatory interpretation, never expose an unqualified final report.
for(const missing of ['transferFirst','transferForecast','transferPolicy','calibrationFirst','calibrationForecast']){const legacy={...valid};delete legacy[missing];const restored=restoreWisconsin(serializeWisconsin(legacy));ck(restored.step===5);ck(restored.report.family==='three');ck(restored.testSeen);}
const bad=valid.calibrationForecast==='larger'?'smaller':'larger';const incorrect=restoreWisconsin(serializeWisconsin({...valid,calibrationFirst:bad,calibrationForecast:bad}));ck(incorrect.step===5);ck(incorrect.calibrationFirst===bad);
console.log(n+' cumulative resume checks passed');
