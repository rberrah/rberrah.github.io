import assert from 'node:assert/strict';
import {restoreWisconsin,serializeWisconsin} from '../../portal/aih/src/wisconsin-ui.mjs';
let n=0;const ck=v=>{assert.ok(v);n++};
const valid={step:6,axis:2,viewed:true,leakSeen:true,leakActive:false,family:'three',reason:'brier',threshold:.7,conclusion:'private text'};
const encoded=serializeWisconsin(valid),r=restoreWisconsin(encoded);
ck(!encoded.includes('private text'));ck(r.step===6);ck(r.report.family==='three');ck(r.report.threshold===.7);ck(r.conclusion==='');ck(restoreWisconsin('garbage').step===0);ck(restoreWisconsin(JSON.stringify({...valid,leakActive:true})).step===0);ck(restoreWisconsin(JSON.stringify({...valid,viewed:false})).step===0);ck(restoreWisconsin(JSON.stringify({...valid,family:'leak'})).step===0);ck(restoreWisconsin(JSON.stringify({...valid,step:2,leakActive:true})).leakActive);
console.log(n+' resume checks passed');

for(const family of ['tree-2','tree-5']){const t=restoreWisconsin(serializeWisconsin({...valid,family}));ck(t.step===6&&t.report.family===family&&t.report.tree!=null);}

for(const probe of [0,1,100,200,300,340]){const v=restoreWisconsin(serializeWisconsin({...valid,probe}));ck(v.probe===probe&&v.report.family==='three');}
ck(restoreWisconsin(JSON.stringify({...valid,probe:99999})).probe===0);ck(restoreWisconsin(JSON.stringify(valid)).probe===0);
