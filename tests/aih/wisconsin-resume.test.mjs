import assert from 'node:assert/strict';
import {restoreWisconsin,serializeWisconsin} from '../../portal/aih/src/wisconsin-ui.mjs';
let n=0;const ck=v=>{assert.ok(v);n++};
const valid={step:6,axis:2,viewed:true,leakSeen:true,leakActive:false,family:'three',reason:'brier',threshold:.7,conclusion:'private text'};
const encoded=serializeWisconsin(valid),r=restoreWisconsin(encoded);
ck(!encoded.includes('private text'));ck(r.step===6);ck(r.report.family==='three');ck(r.report.threshold===.7);ck(r.conclusion==='');ck(restoreWisconsin('garbage').step===0);ck(restoreWisconsin(JSON.stringify({...valid,leakActive:true})).step===0);ck(restoreWisconsin(JSON.stringify({...valid,viewed:false})).step===0);ck(restoreWisconsin(JSON.stringify({...valid,family:'leak'})).step===0);ck(restoreWisconsin(JSON.stringify({...valid,step:2,leakActive:true})).leakActive);
console.log(n+' resume checks passed');
